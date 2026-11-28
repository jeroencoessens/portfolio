class ApiError(Exception):
    """An error the API answers with: {"error": message} and the given HTTP status."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message
