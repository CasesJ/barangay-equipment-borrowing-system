"""Small server-only adapter for grounded report-assistant responses."""
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class AIServiceError(Exception):
    """A safe, user-facing AI-service failure."""


def generate_report_text(*, api_key, model, timeout, instruction, data):
    """Ask the configured model to answer solely from the supplied report data."""
    if not api_key:
        raise AIServiceError("AI reporting is not configured. Add OPENAI_API_KEY to the Flask environment.")
    payload = {
        "model": model,
        "temperature": 0.2,
        "max_tokens": 700,
        "messages": [
            {"role": "system", "content": "You are the Barangay Equipment Reporting Assistant. Use only the supplied system data. Never invent quantities, names, trends, or records. If the data cannot answer a question, say that clearly. Be concise and professional."},
            {"role": "user", "content": f"{instruction}\n\nVerified system data:\n{json.dumps(data, default=str, ensure_ascii=False)}"},
        ],
    }
    request = Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code in (401, 403):
            raise AIServiceError("AI reporting credentials were rejected. Check the server configuration.") from error
        raise AIServiceError("The AI reporting service is unavailable. Please try again shortly.") from error
    except (URLError, TimeoutError, OSError) as error:
        raise AIServiceError("The AI reporting service is unavailable. Please try again shortly.") from error
    try:
        return body["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, AttributeError) as error:
        raise AIServiceError("The AI reporting service returned an invalid response. Please try again.") from error
