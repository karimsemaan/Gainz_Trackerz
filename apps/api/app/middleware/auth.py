from fastapi import Request, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from app.core.security import verify_token

security = HTTPBearer()

async def get_current_user(request: Request):
    # Get user from request state (set by AuthMiddleware)
    return getattr(request.state, 'user_id', None)

class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Skip auth for public endpoints
        public_paths = [
            "/health",
            "/api/docs",
            "/api/redoc",
            "/openapi.json",
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/auth/refresh",
        ]
        
        if any(request.url.path.startswith(path) for path in public_paths):
            return await call_next(request)
        
        # Extract token from Authorization header
        authorization = request.headers.get("Authorization")
        if not authorization or not authorization.startswith("Bearer "):
            return Response(content="Unauthorized", status_code=401)
        
        token = authorization.replace("Bearer ", "")
        user_id = verify_token(token)
        
        if not user_id:
            return Response(content="Invalid token", status_code=401)
        
        # Add user_id to request state
        request.state.user_id = user_id
        
        response = await call_next(request)
        return response