import os
import json
from typing import AsyncGenerator

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from openai import AsyncOpenAI
from supabase import create_client, Client
from langsmith import traceable

router = APIRouter()
security = HTTPBearer()

openai_client = AsyncOpenAI(api_key=os.environ["OPENAI_API_KEY"])


def get_supabase() -> Client:
    return create_client(
        os.environ["SUPABASE_URL"],
        os.environ["SUPABASE_SERVICE_ROLE_KEY"],
    )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    supabase = get_supabase()
    response = supabase.auth.get_user(credentials.credentials)
    if not response.user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return {"id": response.user.id, "email": response.user.email}


class SendMessageRequest(BaseModel):
    content: str


# --- Thread endpoints ---

@router.post("/threads")
async def create_thread(user: dict = Depends(get_current_user)):
    supabase = get_supabase()

    # Create OpenAI thread
    openai_thread = await openai_client.beta.threads.create()

    # Store in Supabase
    result = (
        supabase.table("threads")
        .insert({
            "user_id": user["id"],
            "title": "New Chat",
            "openai_thread_id": openai_thread.id,
        })
        .execute()
    )

    return result.data[0]


@router.get("/threads")
async def list_threads(user: dict = Depends(get_current_user)):
    supabase = get_supabase()
    result = (
        supabase.table("threads")
        .select("*")
        .eq("user_id", user["id"])
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


# --- Message endpoints ---

@router.get("/threads/{thread_id}/messages")
async def list_messages(thread_id: str, user: dict = Depends(get_current_user)):
    supabase = get_supabase()

    # Verify thread belongs to user
    thread = (
        supabase.table("threads")
        .select("id")
        .eq("id", thread_id)
        .eq("user_id", user["id"])
        .maybe_single()
        .execute()
    )
    if not thread.data:
        raise HTTPException(status_code=404, detail="Thread not found")

    result = (
        supabase.table("messages")
        .select("*")
        .eq("thread_id", thread_id)
        .order("created_at", asc=True)
        .execute()
    )
    return result.data


@router.post("/threads/{thread_id}/messages")
async def send_message(
    thread_id: str,
    body: SendMessageRequest,
    user: dict = Depends(get_current_user),
):
    supabase = get_supabase()

    # Verify thread belongs to user and get openai_thread_id
    thread_result = (
        supabase.table("threads")
        .select("id, openai_thread_id")
        .eq("id", thread_id)
        .eq("user_id", user["id"])
        .maybe_single()
        .execute()
    )
    if not thread_result.data:
        raise HTTPException(status_code=404, detail="Thread not found")

    openai_thread_id = thread_result.data["openai_thread_id"]

    # Store user message
    supabase.table("messages").insert({
        "thread_id": thread_id,
        "role": "user",
        "content": body.content,
    }).execute()

    # Update thread title from first message (if still default)
    thread_data = thread_result.data
    threads_check = (
        supabase.table("threads")
        .select("title")
        .eq("id", thread_id)
        .maybe_single()
        .execute()
    )
    if threads_check.data and threads_check.data["title"] == "New Chat":
        title = body.content[:60]
        supabase.table("threads").update({"title": title}).eq("id", thread_id).execute()

    return StreamingResponse(
        _stream_response(supabase, thread_id, openai_thread_id, body.content),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@traceable(name="openai_responses_chat")
async def _stream_response(
    supabase: Client,
    thread_id: str,
    openai_thread_id: str,
    user_message: str,
) -> AsyncGenerator[str, None]:
    # Add user message to OpenAI thread
    await openai_client.beta.threads.messages.create(
        thread_id=openai_thread_id,
        role="user",
        content=user_message,
    )

    full_response = ""

    # Stream the run
    async with openai_client.beta.threads.runs.stream(
        thread_id=openai_thread_id,
        assistant_id=await _get_or_create_assistant(),
    ) as stream:
        async for delta in stream.text_deltas:
            full_response += delta
            yield f"data: {json.dumps({'delta': delta})}\n\n"

    # Store assistant response
    supabase.table("messages").insert({
        "thread_id": thread_id,
        "role": "assistant",
        "content": full_response,
    }).execute()

    yield "data: [DONE]\n\n"


_assistant_id: str | None = None


async def _get_or_create_assistant() -> str:
    global _assistant_id
    if _assistant_id:
        return _assistant_id

    assistant = await openai_client.beta.assistants.create(
        name="RAG Assistant",
        instructions=(
            "You are a helpful assistant. Answer questions clearly and concisely. "
            "If you have access to files via file_search, use them to provide accurate answers."
        ),
        model="gpt-4o-mini",
        tools=[{"type": "file_search"}],
    )
    _assistant_id = assistant.id
    return _assistant_id
