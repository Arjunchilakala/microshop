import asyncio
import json
import logging
import os

from aiokafka import AIOKafkaConsumer

KAFKA_BOOTSTRAP_SERVERS = os.environ.get("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
ORDERS_TOPIC = "orders"
CONSUMER_GROUP = "notifications-worker"

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("notifications-worker")


def handle_order(order: dict) -> None:
    logger.info(
        "Notification: order %s for %s (%d item(s)) has been placed",
        order["order_id"],
        order["customer_email"],
        len(order["items"]),
    )


async def consume() -> None:
    consumer = AIOKafkaConsumer(
        ORDERS_TOPIC,
        bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
        group_id=CONSUMER_GROUP,
        value_deserializer=lambda value: json.loads(value.decode("utf-8")),
        auto_offset_reset="earliest",
    )
    await consumer.start()
    logger.info("Started consuming topic '%s' as group '%s'", ORDERS_TOPIC, CONSUMER_GROUP)
    try:
        async for message in consumer:
            handle_order(message.value)
    finally:
        await consumer.stop()


if __name__ == "__main__":
    asyncio.run(consume())
