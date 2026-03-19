import truststore
truststore.inject_into_ssl()

from typing import List, Tuple
from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_huggingface import HuggingFaceEndpointEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.prompts import PromptTemplate
from langchain_core.runnables import RunnableParallel, RunnablePassthrough, RunnableLambda
from langchain_core.output_parsers import StrOutputParser


class VideoRAGPipeline:
    """RAG pipeline for processing YouTube video transcripts and answering questions."""

    def __init__(self, video_id: str, language: str = "en"):
        self.video_id = video_id
        self.language = language
        self.transcript = None
        self.chunks = []
        self.vector_store = None
        self.retriever = None
        self.chain = None
        self.chat_history = []

        # Initialize Gemini components with HuggingFace API fallback
        self.use_gemini = True
        try:
            self.embeddings = GoogleGenerativeAIEmbeddings(model="gemini-embedding-001")
            print("Using Gemini embeddings")
        except Exception as e:
            print(f"Gemini initialization failed, falling back to HuggingFace API: {e}")
            self.use_gemini = False
            # Use HuggingFace Inference API (cloud-based, no local model needed)
            import os
            hf_token = os.getenv("HUGGINGFACEHUB_API_TOKEN") or os.getenv("HF_TOKEN")
            if not hf_token:
                print("⚠ Warning: HUGGINGFACEHUB_API_TOKEN not found in .env. Using free tier (rate limited)")

            self.embeddings = HuggingFaceEndpointEmbeddings(
                model="sentence-transformers/all-MiniLM-L6-v2",
                huggingfacehub_api_token=hf_token
            )

        self.llm = ChatGoogleGenerativeAI(model="gemini-2.5-flash", temperature=0.2)

        # Text splitter configuration
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=2000,  # Increased to reduce number of chunks
            chunk_overlap=300
        )

        # Prompt template
        self.prompt = PromptTemplate(
            template="""You are a helpful assistant answering questions about a YouTube video.
Answer ONLY from the provided transcript context below.
If the context is insufficient to answer the question, say you don't know.

Context from video transcript:
{context}

Question: {question}

Answer:""",
            input_variables=["context", "question"]
        )

    def fetch_transcript(self) -> str:
        """Fetch transcript for the video in specified language."""
        try:
            # Create API instance and fetch transcript
            ytt_api = YouTubeTranscriptApi()
            fetched_transcript = ytt_api.fetch(self.video_id, languages=[self.language])

            # Flatten to plain text (FetchedTranscript is iterable with .text attribute)
            self.transcript = " ".join(snippet.text for snippet in fetched_transcript)

            return self.transcript

        except TranscriptsDisabled:
            raise Exception(f"Transcripts are disabled for video {self.video_id}")
        except Exception as e:
            raise Exception(f"Could not retrieve transcript in language '{self.language}': {str(e)}")

    def create_chunks(self) -> List:
        """Split transcript into chunks."""
        if not self.transcript:
            raise Exception("No transcript available. Call fetch_transcript() first.")

        self.chunks = self.text_splitter.create_documents([self.transcript])
        return self.chunks

    def create_vector_store(self):
        """Create FAISS vector store from chunks with fallback to HuggingFace."""
        if not self.chunks:
            raise Exception("No chunks available. Call create_chunks() first.")

        try:
            # Try with Gemini first
            self.vector_store = FAISS.from_documents(self.chunks, self.embeddings)
            self.retriever = self.vector_store.as_retriever(
                search_type="similarity",
                search_kwargs={"k": 4}
            )
            print(f"✓ Vector store created successfully with {'Gemini' if self.use_gemini else 'HuggingFace'} embeddings")

        except Exception as e:
            # If Gemini rate limit is hit, switch to HuggingFace API
            if ("RESOURCE_EXHAUSTED" in str(e) or "429" in str(e)) and self.use_gemini:
                print(f"⚠ Gemini rate limit hit, switching to HuggingFace API...")
                self.use_gemini = False

                import os
                hf_token = os.getenv("HUGGINGFACEHUB_API_TOKEN") or os.getenv("HF_TOKEN")
                if not hf_token:
                    print("⚠ Warning: HUGGINGFACEHUB_API_TOKEN not found. Using free tier (rate limited)")

                self.embeddings = HuggingFaceEndpointEmbeddings(
                    model="sentence-transformers/all-MiniLM-L6-v2",
                    huggingfacehub_api_token=hf_token
                )
                # Retry with HuggingFace API
                self.vector_store = FAISS.from_documents(self.chunks, self.embeddings)
                self.retriever = self.vector_store.as_retriever(
                    search_type="similarity",
                    search_kwargs={"k": 4}
                )
                print("✓ Vector store created with HuggingFace API (fallback)")
            else:
                raise

    def build_chain(self):
        """Build the RAG chain."""
        if not self.retriever:
            raise Exception("No retriever available. Call create_vector_store() first.")

        def format_docs(retrieved_docs):
            """Format retrieved documents into context string."""
            return "\n\n".join(doc.page_content for doc in retrieved_docs)

        # Create parallel chain for context and question
        parallel_chain = RunnableParallel({
            "context": self.retriever | RunnableLambda(format_docs),
            "question": RunnablePassthrough()
        })

        # Build full chain
        parser = StrOutputParser()
        self.chain = parallel_chain | self.prompt | self.llm | parser

    def process(self) -> int:
        """Complete processing pipeline: fetch, chunk, embed, and build chain."""
        self.fetch_transcript()
        self.create_chunks()
        self.create_vector_store()
        self.build_chain()

        return len(self.chunks)

    def ask_question(self, question: str) -> Tuple[str, List[str]]:
        """Ask a question and get an answer with sources."""
        if not self.chain:
            raise Exception("Chain not built. Call process() first.")

        # Get answer
        answer = self.chain.invoke(question)

        # Get source documents
        retrieved_docs = self.retriever.invoke(question)
        sources = [doc.page_content[:200] + "..." for doc in retrieved_docs]

        # Store in chat history
        self.chat_history.append({
            "question": question,
            "answer": answer
        })

        return answer, sources

    def get_chat_history(self) -> List[dict]:
        """Get the chat history for this video."""
        return self.chat_history

    def clear_chat_history(self):
        """Clear the chat history."""
        self.chat_history = []
