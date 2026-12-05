"""
VitaVerse WebSocket Connection Manager
Broadcasts real-time (<50 ms) VR state, safety alerts, and memory audio updates
to all connected React consoles and Unity VR clients.
"""

from typing import Any, Dict, List
from fastapi import WebSocket


class VRSyncConnectionManager:
    def __init__(self) -> None:
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, event_type: str, payload: Dict[str, Any]) -> None:
        message = {"event": event_type, "data": payload}
        stale: List[WebSocket] = []
        for ws in list(self.active_connections):
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(ws)


ws_manager = VRSyncConnectionManager()
