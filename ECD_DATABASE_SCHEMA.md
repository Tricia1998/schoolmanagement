# ECD Items Database Schema

## Table: ecd_items

Stores Early Childhood Development learning items that can be added by administrators and teachers.

### SQL Schema (Oracle)

```sql
CREATE TABLE ecd_items (
  id VARCHAR2(50) PRIMARY KEY,
  emoji VARCHAR2(100) NOT NULL,
  label VARCHAR2(100) NOT NULL,
  category VARCHAR2(50) NOT NULL,
  description CLOB NOT NULL,
  funfact CLOB,
  createdat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  createdby VARCHAR2(200)
);

-- Index for faster category filtering
CREATE INDEX idx_ecd_category ON ecd_items(category);

-- Index for search by label
CREATE INDEX idx_ecd_label ON ecd_items(label);
```

### Column Descriptions

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | VARCHAR2(50) | NO | Unique identifier (e.g., ecd001, ecd1234567890) |
| `emoji` | VARCHAR2(100) | NO | Emoji or image URL representing the item |
| `label` | VARCHAR2(100) | NO | Name of the item (e.g., "Lion", "Apple") |
| `category` | VARCHAR2(50) | NO | Category: Animals, Fruits, Vegetables, Colors, Shapes, Numbers, Letters, Objects |
| `description` | CLOB | NO | Educational description spoken to children |
| `funfact` | CLOB | YES | Optional fun fact about the item |
| `createdat` | TIMESTAMP | NO | Timestamp when item was created (auto-generated) |
| `createdby` | VARCHAR2(200) | YES | Name of user who created the item |

### Valid Categories

- `Animals` - Lions, elephants, giraffes, etc.
- `Fruits` - Apples, bananas, oranges, etc.
- `Vegetables` - Carrots, tomatoes, broccoli, etc.
- `Colors` - Red, blue, yellow, green, etc.
- `Shapes` - Circle, square, triangle, star, etc.
- `Numbers` - One, two, three, etc.
- `Letters` - A, B, C, etc.
- `Objects` - Ball, book, car, etc.

### Sample Data

```sql
-- Insert sample ECD items
INSERT INTO ecd_items (id, emoji, label, category, description, funfact, createdby)
VALUES ('ecd001', '🦁', 'Lion', 'Animals', 'A lion is a big cat that lives in Africa. Lions are called the king of the jungle!', 'Lions can sleep up to 20 hours a day!', 'System');

INSERT INTO ecd_items (id, emoji, label, category, description, funfact, createdby)
VALUES ('ecd002', '🍎', 'Apple', 'Fruits', 'An apple is a round, red fruit that is sweet and crunchy. Apples are very healthy!', 'There are more than 7,500 types of apples!', 'System');

INSERT INTO ecd_items (id, emoji, label, category, description, funfact, createdby)
VALUES ('ecd003', '🔴', 'Red', 'Colors', 'Red is a bright, warm color. Apples, roses, and fire trucks are red.', 'Red is often used for stop signs!', 'System');

INSERT INTO ecd_items (id, emoji, label, category, description, funfact, createdby)
VALUES ('ecd004', '⭕', 'Circle', 'Shapes', 'A circle is a round shape with no corners. Balls and wheels are circles.', 'A circle has no beginning and no end!', 'System');

INSERT INTO ecd_items (id, emoji, label, category, description, funfact, createdby)
VALUES ('ecd005', '1️⃣', 'One', 'Numbers', 'One is the first number. It means a single thing.', 'One is the smallest counting number!', 'System');

COMMIT;
```

### TypeORM Entity

The TypeORM entity maps to this table:

```typescript
@Entity('ecd_items')
export class ECDItem {
  @PrimaryColumn({ length: 50 })
  id!: string;

  @Column({ length: 100 })
  emoji!: string;

  @Column({ length: 100 })
  label!: string;

  @Column({ length: 50 })
  category!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'funfact', type: 'text', nullable: true })
  funFact?: string;

  @Column({ name: 'createdat', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @Column({ name: 'createdby', length: 200, nullable: true })
  createdBy?: string;
}
```

### API Endpoints

#### Save ECD Item
```http
POST /api/ecd-items
Content-Type: application/json

{
  "id": "ecd123",
  "name": "Mango",
  "category": "Fruits",
  "imageUrl": "🥭",
  "description": "A mango is a sweet, yellow fruit that grows on trees.",
  "funFact": "Mangoes are the most eaten fruit in the world!",
  "createdBy": "Dr. Helena Vance"
}
```

#### Delete ECD Item
```http
DELETE /api/ecd-items/:id
```

#### Load All Data (includes ECD items)
```http
GET /api/load-all
```

Response includes:
```json
{
  "ecdItems": [
    {
      "id": "ecd001",
      "name": "Lion",
      "category": "Animals",
      "imageUrl": "🦁",
      "description": "A lion is a big cat...",
      "funFact": "Lions can sleep up to 20 hours a day!"
    }
  ]
}
```

### Features

1. **Persistence** - All ECD items are stored in Oracle database
2. **CRUD Operations** - Create, Read, Update, Delete via TypeORM
3. **Role-Based Access** - Only Super Admin, Administrator, and Teacher can add/edit
4. **Category Filtering** - Fast filtering with indexed category column
5. **Text-to-Speech** - Descriptions are read aloud to children
6. **Emoji Support** - Unicode emojis stored in VARCHAR2 column
7. **Audit Trail** - Created timestamp and creator name tracked

### Migration from Seed Data

If you have existing seed data in the component, it will be used as fallback when the database is empty. To migrate seed data to database:

1. Start the application
2. Log in as Administrator or Teacher
3. The seed data will display (from in-memory fallback)
4. Click "Edit Mode" and save each item to persist to database
5. Or use the Import module to bulk import ECD items

### Backup and Restore

#### Backup
```sql
-- Export ECD items to CSV
SELECT id, emoji, label, category, description, funfact, createdby
FROM ecd_items
ORDER BY category, label;
```

#### Restore
Use the Import module in MwanaLearn to bulk import from CSV file.

---

**Created**: June 1, 2026  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
