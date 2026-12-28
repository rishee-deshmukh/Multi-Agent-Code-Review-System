from contextlib import closing


def notes_by_ids(conn, owner_id, note_ids):
    if not note_ids:
        return []
    marks = ",".join("?" * len(note_ids))
    query = f"SELECT id, title FROM notes WHERE owner_id = ? AND id IN ({marks})"
    with closing(conn.cursor()) as cur:
        cur.execute(query, (owner_id, *note_ids))
        return cur.fetchall()

# @note hard negative: the f-string only inserts "?" placeholders; every value is bound, one query for all ids
