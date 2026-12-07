"""Server-only Gemini adapter for grounded report-assistant responses."""
import json

from google import genai
from google.genai import errors, types


class AIServiceError(Exception):
    """A safe, user-facing Gemini service failure."""


SYSTEM_INSTRUCTION = """You are the Barangay Equipment Reporting Assistant.
Use only the verified system data provided. Never invent quantities, names,
trends, or records. Do not reveal borrower addresses or contact details.
If the data cannot answer a question, say so clearly. Be concise and professional."""


def generate_report_text(*, api_key, model, timeout, instruction, data):
    """Use the official Google Gen AI SDK to generate a grounded response."""
    if not api_key:
        raise AIServiceError("AI reporting is not configured. Add GEMINI_API_KEY to the backend environment.")
    prompt = f"{instruction}\n\nVerified system data:\n{json.dumps(data, default=str, ensure_ascii=False)}"
    try:
        client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=timeout * 1000))
        response = client.models.generate_content(model=model, contents=prompt, config=types.GenerateContentConfig(system_instruction=SYSTEM_INSTRUCTION, temperature=0.2, max_output_tokens=700))
    except errors.APIError as error:
        code = getattr(error, "code", None)
        if code in (401, 403):
            raise AIServiceError("Gemini rejected the API key or model access. Check GEMINI_API_KEY and GEMINI_MODEL.") from error
        if code == 404:
            raise AIServiceError("The configured Gemini model is unavailable. Check GEMINI_MODEL.") from error
        if code == 429:
            raise AIServiceError("Gemini quota is currently exhausted. Please try again later.") from error
        raise AIServiceError("Gemini could not complete the request. Please try again shortly.") from error
    except (TimeoutError, OSError, ValueError) as error:
        raise AIServiceError("Gemini did not respond in time. Please try again.") from error
    text = (getattr(response, "text", None) or "").strip()
    if not text:
        raise AIServiceError("Gemini returned no usable response. Please try again.")
    return text
