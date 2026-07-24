import json
import os
import uuid
from contextlib import asynccontextmanager

from aiokafka import AIOKafkaProducer
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

KAFKA_BOOTSTRAP_SERVERS = os.environ.get("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
ORDERS_TOPIC = "orders"

producer: AIOKafkaProducer | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global producer
    producer = AIOKafkaProducer(
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        value_serializer=lambda value: json.dumps(value).encode("utf-8"),
    )
    await producer.start()
    yield
    await producer.stop()


app = FastAPI(title="orders-api", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class OrderItem(BaseModel):
    product_id: int
    quantity: int


class OrderRequest(BaseModel):
    customer_email: str
    items: list[OrderItem]


class OrderResponse(BaseModel):
    order_id: str
    status: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/orders", response_model=OrderResponse)
async def create_order(order: OrderRequest):
    order_id = str(uuid.uuid4())
    event = {
        "order_id": order_id,
        "customer_email": order.customer_email,
        "items": [item.model_dump() for item in order.items],
    }
    await producer.send_and_wait(ORDERS_TOPIC, event)
    return OrderResponse(order_id=order_id, status="accepted")
