"""
Lightweight schema sync — adds columns that exist in the SQLAlchemy models
but are missing from the live database tables.

This is NOT a full migration tool like Alembic. It only handles the common
case of new nullable columns being added to models.
"""

import logging

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase

logger = logging.getLogger("creative_hut")


def sync_schema(engine: Engine, base: type[DeclarativeBase]) -> None:
    """Compare each model's columns to the DB and ALTER TABLE for any missing."""
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()

    for table_name, table in base.metadata.tables.items():
        if table_name not in existing_tables:
            continue  # table was just created by create_all — nothing to sync

        db_columns = {col["name"] for col in inspector.get_columns(table_name)}

        for column in table.columns:
            if column.name in db_columns:
                continue

            # Build the column type string for PostgreSQL
            col_type = column.type.compile(engine.dialect)
            nullable = "NULL" if column.nullable else "NOT NULL"
            default = ""
            if column.server_default is not None:
                default = f" DEFAULT {column.server_default.arg}"

            stmt = f'ALTER TABLE "{table_name}" ADD COLUMN "{column.name}" {col_type} {nullable}{default}'

            logger.info("Schema sync: adding missing column — %s", stmt)
            with engine.begin() as conn:
                conn.execute(text(stmt))
