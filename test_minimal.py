import os
os.environ["GOOGLE_API_KEY"] = "AIzaSyDOXEIepRVMyvePvMAerDNuYZd5GWqs9yY"

from langchain_google_genai import GoogleGenerativeAIEmbeddings

embeddings = GoogleGenerativeAIEmbeddings(model="gemini-embedding-001")

# Test with just one embedding
try:
    result = embeddings.embed_query("This is a test")
    print(f"✓ Embedding works! Dimension: {len(result)}")
    print(f"✓ Your API quota has remaining capacity for at least 1 request")
except Exception as e:
    print(f"✗ Still rate limited: {str(e)[:200]}")
    print("\nYou need to either:")
    print("  1. Wait for quota reset (check: https://ai.dev/rate-limit)")
    print("  2. Upgrade to paid tier")
    print("  3. Use a different API key")

