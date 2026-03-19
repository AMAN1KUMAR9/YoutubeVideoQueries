import truststore
truststore.inject_into_ssl()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
import os
from dotenv import load_dotenv

from rag_pipeline import VideoRAGPipeline

load_dotenv()

app = FastAPI(title="YouTube Video Query API")

# CORS configuration for browser extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify extension origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory cache for video pipelines
video_cache: Dict[str, VideoRAGPipeline] = {}


class ProcessVideoRequest(BaseModel):
    video_id: str
    language: str = "en"


class AskQuestionRequest(BaseModel):
    video_id: str
    question: str


class LanguageInfo(BaseModel):
    language: str
    language_code: str
    is_generated: bool
    is_translatable: bool


class LanguageResponse(BaseModel):
    video_id: str
    available_languages: List[LanguageInfo]
    error: Optional[str] = None


class ProcessVideoResponse(BaseModel):
    video_id: str
    language: str
    status: str
    message: str
    chunk_count: Optional[int] = None


class AnswerResponse(BaseModel):
    video_id: str
    question: str
    answer: str
    sources: List[str]


class CachedVideo(BaseModel):
    video_id: str
    language: str
    chunk_count: int


@app.get("/")
async def root():
    return {"message": "YouTube Video Query API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.get("/available-languages/{video_id}")
async def get_available_languages(video_id: str):
    """Get list of available transcript languages for a video."""
    try:
        from youtube_transcript_api import YouTubeTranscriptApi

        ytt_api = YouTubeTranscriptApi()
        transcript_list = ytt_api.list(video_id)

        languages = []
        for transcript in transcript_list:
            languages.append(LanguageInfo(
                language=transcript.language,
                language_code=transcript.language_code,
                is_generated=transcript.is_generated,
                is_translatable=transcript.is_translatable
            ))

        return LanguageResponse(
            video_id=video_id,
            available_languages=languages
        )

    except Exception as e:
        raise HTTPException(
            status_code=404,
            detail=f"Could not fetch transcript information: {str(e)}"
        )


@app.post("/process-video", response_model=ProcessVideoResponse)
async def process_video(request: ProcessVideoRequest):
    """Process a YouTube video: fetch transcript, create embeddings, and cache."""
    try:
        # Check if already cached
        if request.video_id in video_cache:
            pipeline = video_cache[request.video_id]
            return ProcessVideoResponse(
                video_id=request.video_id,
                language=pipeline.language,
                status="already_cached",
                message="Video already processed and cached",
                chunk_count=len(pipeline.chunks)
            )

        # Create new pipeline
        pipeline = VideoRAGPipeline(video_id=request.video_id, language=request.language)

        # Process the video
        chunk_count = pipeline.process()

        # Cache it
        video_cache[request.video_id] = pipeline

        return ProcessVideoResponse(
            video_id=request.video_id,
            language=request.language,
            status="success",
            message="Video processed successfully",
            chunk_count=chunk_count
        )

    except Exception as e:
        error_msg = str(e)

        # Check if it's a language availability error
        if "Could not retrieve" in error_msg or "transcript" in error_msg.lower():
            raise HTTPException(
                status_code=404,
                detail=f"Transcript not available in '{request.language}'. Use /available-languages/{request.video_id} to see options."
            )

        raise HTTPException(status_code=500, detail=f"Error processing video: {error_msg}")


@app.post("/ask-question", response_model=AnswerResponse)
async def ask_question(request: AskQuestionRequest):
    """Ask a question about a cached video."""
    if request.video_id not in video_cache:
        raise HTTPException(
            status_code=404,
            detail=f"Video {request.video_id} not found in cache. Process it first using /process-video"
        )

    try:
        pipeline = video_cache[request.video_id]
        answer, sources = pipeline.ask_question(request.question)

        return AnswerResponse(
            video_id=request.video_id,
            question=request.question,
            answer=answer,
            sources=sources
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating answer: {str(e)}")


@app.get("/cached-videos", response_model=List[CachedVideo])
async def get_cached_videos():
    """Get list of all cached videos."""
    cached = []
    for video_id, pipeline in video_cache.items():
        cached.append(CachedVideo(
            video_id=video_id,
            language=pipeline.language,
            chunk_count=len(pipeline.chunks)
        ))

    return cached


@app.delete("/clear-cache/{video_id}")
async def clear_cache(video_id: str):
    """Clear cache for a specific video."""
    if video_id not in video_cache:
        raise HTTPException(status_code=404, detail=f"Video {video_id} not found in cache")

    del video_cache[video_id]

    return {"status": "success", "message": f"Cache cleared for video {video_id}"}


@app.delete("/clear-all-cache")
async def clear_all_cache():
    """Clear all cached videos."""
    count = len(video_cache)
    video_cache.clear()

    return {"status": "success", "message": f"Cleared {count} videos from cache"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
