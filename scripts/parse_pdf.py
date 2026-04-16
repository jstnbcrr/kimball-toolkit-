#!/usr/bin/env python3
"""
Parse The Data Warehouse Toolkit PDF into structured chapter JSON.
Run once: python3 scripts/parse_pdf.py
Output: src/data/chapters.json
"""

import json
import re
import os
import sys

PDF_PATH = os.path.join(os.path.dirname(__file__), "..", "The_Data_Warehouse_Toolkit_-_Kimball.pdf")
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "data", "chapters.json")

# Known chapter structure for The Data Warehouse Toolkit 3rd Edition
# Used as fallback / validation
KNOWN_CHAPTERS = [
    {"number": 1, "title": "Data Warehousing, Business Intelligence, and Dimensional Modeling Primer"},
    {"number": 2, "title": "Kimball Dimensional Modeling Techniques Overview"},
    {"number": 3, "title": "Retail Sales"},
    {"number": 4, "title": "Inventory"},
    {"number": 5, "title": "Procurement"},
    {"number": 6, "title": "Order Management"},
    {"number": 7, "title": "Accounting"},
    {"number": 8, "title": "Customer Relationship Management"},
    {"number": 9, "title": "Human Resources Management"},
    {"number": 10, "title": "Financial Services"},
    {"number": 11, "title": "Telecommunications"},
    {"number": 12, "title": "Transportation"},
    {"number": 13, "title": "Education"},
    {"number": 14, "title": "Healthcare"},
    {"number": 15, "title": "Electronic Commerce"},
    {"number": 16, "title": "Insurance"},
    {"number": 17, "title": "ETL Subsystems and Techniques"},
    {"number": 18, "title": "Handling Late Arriving Dimensions and Facts"},
    {"number": 19, "title": "Supercharging Queries with Aggregate Navigators"},
    {"number": 20, "title": "ETL System Design and Development"},
    {"number": 21, "title": "Big Data Analytics"},
]

def try_parse_with_pdfplumber():
    try:
        import pdfplumber
    except ImportError:
        print("pdfplumber not found. Install with: pip install pdfplumber")
        return None

    if not os.path.exists(PDF_PATH):
        print(f"PDF not found at: {PDF_PATH}")
        print("Please place the PDF at the project root as: The_Data_Warehouse_Toolkit_-_Kimball.pdf")
        return None

    print(f"Parsing PDF: {PDF_PATH}")
    chapters = []
    current_chapter = None
    current_text = []
    current_page_start = 0

    # Pattern to detect chapter headings
    chapter_pattern = re.compile(
        r'^(CHAPTER\s+(\d+)\s*[\n\r]+(.+?))\s*$|^(Chapter\s+(\d+)[\s:]+(.+?))\s*$',
        re.MULTILINE | re.IGNORECASE
    )

    with pdfplumber.open(PDF_PATH) as pdf:
        total_pages = len(pdf.pages)
        print(f"Total pages: {total_pages}")

        for page_num, page in enumerate(pdf.pages):
            if page_num % 50 == 0:
                print(f"  Processing page {page_num}/{total_pages}...")

            text = page.extract_text()
            if not text:
                continue

            # Check for chapter boundary
            match = chapter_pattern.search(text)
            if match:
                # Save previous chapter
                if current_chapter:
                    chapters.append({
                        "number": current_chapter["number"],
                        "title": current_chapter["title"],
                        "content": "\n".join(current_text).strip(),
                        "pageStart": current_page_start,
                        "pageEnd": page_num - 1,
                    })

                # Extract chapter number and title
                if match.group(2):
                    ch_num = int(match.group(2))
                    ch_title = match.group(3).strip()
                else:
                    ch_num = int(match.group(5))
                    ch_title = match.group(6).strip()

                current_chapter = {"number": ch_num, "title": ch_title}
                current_text = [text]
                current_page_start = page_num
            elif current_chapter:
                current_text.append(text)

        # Save last chapter
        if current_chapter:
            chapters.append({
                "number": current_chapter["number"],
                "title": current_chapter["title"],
                "content": "\n".join(current_text).strip(),
                "pageStart": current_page_start,
                "pageEnd": total_pages - 1,
            })

    print(f"Extracted {len(chapters)} chapters")
    return chapters


def generate_demo_chapters():
    """Generate demo chapter data based on known Kimball content for development."""
    print("Generating demo chapter data (no PDF found)...")

    demo_content = {
        1: """Chapter 1: Data Warehousing, Business Intelligence, and Dimensional Modeling Primer

The goal of data warehousing and business intelligence (DW/BI) is simple: present information to the business community in a way that it is trustworthy, accessible, and understandable.

DIMENSIONAL MODELING OVERVIEW

Dimensional modeling is a design technique for databases intended to support end-user queries in a data warehouse. It is oriented around understandability and performance. Although dimensional modeling of historical data is quite different from third normal form (3NF) modeling, it is entirely complementary.

Dimensional models are implemented on relational database management systems and are referred to as star schemas. A dimensional model contains the same information as a normalized model, but packages the data in a format that delivers user understandability, query performance, and resilience to change.

STAR SCHEMA

The star schema is the simplest form of a dimensional model. The star schema consists of one or more fact tables referencing any number of dimension tables. The schema is called a "star schema" because the diagram of the schema resembles a star, with the fact table in the center and the dimension tables surrounding it.

FACT TABLES

Fact tables contain the measurements or metrics of the business process being analyzed. The fact table also contains foreign keys that reference dimension tables. The fact table represents a many-to-many relationship between dimensions.

Most fact tables contain numerical values called facts. Facts are most useful when they are numeric and additive.

There are three types of fact tables:
1. Transaction fact tables - capture measurements at a single moment in time
2. Periodic snapshot fact tables - capture cumulative performance at regular intervals
3. Accumulating snapshot fact tables - capture the lifecycle of a business process

DIMENSION TABLES

Dimension tables contain the descriptive attributes of the measurements. Dimension tables are generally wide, flat denormalized tables with many low-cardinality text attributes.

Every dimension table should have a single primary key column. This key is called a surrogate key - it has no business meaning and is assigned sequentially.

THE GRAIN

Declaring the grain means specifying exactly what a single fact table row represents. Grain is the most important decision in dimensional design. You must declare the grain before choosing dimensions or facts.

SLOWLY CHANGING DIMENSIONS (SCD)

Dimension attributes sometimes change slowly over time. Kimball identifies several techniques:
- SCD Type 1: Overwrite the old value (no history preserved)
- SCD Type 2: Add a new row (full history preserved)
- SCD Type 3: Add a new column (limited history preserved)

CONFORMED DIMENSIONS

A conformed dimension means the same thing with every possible fact table to which it is joined. The date dimension attached to the sales fact table is identical to the date dimension attached to the inventory fact table.

KIMBALL'S FOUR-STEP DIMENSIONAL DESIGN PROCESS

1. Select the business process
2. Declare the grain
3. Identify the dimensions
4. Identify the facts

These four steps define what is represented in the dimensional model, ensuring the model is complete and consistent.

DIMENSIONAL MODELING MYTHS

Myth 1: Dimensional models are only for summary data.
Reality: Dimensional models should be built on the most granular data available.

Myth 2: Dimensional models are departmental, not enterprise.
Reality: With conformed dimensions and facts, dimensional models support enterprise-wide integration.

Myth 3: Dimensional models are not scalable.
Reality: The world's largest databases use dimensional models.

Myth 4: Dimensional models are only for predictable usage.
Reality: Ad hoc query performance is actually better with dimensional models.

ENTERPRISE BUS MATRIX

The enterprise bus matrix is the master blueprint of the DW/BI system. Rows represent business processes and columns represent dimensions. Each intersection indicates whether a dimension participates in a business process.

DEGENERATE DIMENSIONS

A degenerate dimension is a dimension key in the fact table that has no corresponding dimension table. The dimension key is an operational transaction number such as an order number or invoice number.

JUNK DIMENSIONS

A junk dimension is a collection of random transactional codes, flags, and indicators. Rather than having many small dimensions cluttering the design, these are combined into a single junk dimension.""",

        2: """Chapter 2: Kimball Dimensional Modeling Techniques Overview

This chapter provides a concise overview of all Kimball dimensional modeling techniques, serving as a reference for the patterns described throughout the book.

FUNDAMENTAL CONCEPTS

The Kimball approach centers on delivering data to business users in a way that is understandable and enables fast query performance. The star schema is the fundamental building block.

BASIC FACT TABLE TECHNIQUES

Additive Facts: Facts that can be summed across any dimension. Revenue, quantity sold, cost are all additive.

Semi-Additive Facts: Facts that can be summed across some dimensions but not all. Account balances are semi-additive - you can sum them across customers but not across time.

Non-Additive Facts: Facts that cannot be summed at all. Ratios and percentages are non-additive. You should store the components and calculate the ratio.

Nulls in Fact Tables: Avoid null foreign keys in fact tables. Use a special "Not Applicable" dimension row instead.

FACTLESS FACT TABLES

A factless fact table captures the occurrence of an event without any numeric measures. Examples include:
- Attendance at events
- Student enrollment records
- Coverage/eligibility tables

AGGREGATE FACT TABLES

Aggregate fact tables are simple numeric rollups of atomic fact table data built solely to accelerate query performance. Aggregate navigators automatically route queries to the most appropriate aggregate.

BASIC DIMENSION TABLE TECHNIQUES

Dimension Surrogate Keys: Every dimension table should use a surrogate key as the primary key, not the natural key from the source system.

Natural and Durable Supernatural Keys: The natural key is the identifier assigned by the operational system. A durable supernatural key is used to correlate rows across SCD history.

Drilling Down: Adding a row header from a dimension in your report; adds detail to the query.

Degeneracy: Degenerate dimensions live in the fact table as a dimension key without a corresponding dimension table.

SLOWLY CHANGING DIMENSION TECHNIQUES

Type 0 - Retain Original: Attribute value never changes. Applies to "original" attributes.
Type 1 - Overwrite: Attribute reflects the most recent value. No history.
Type 2 - Add New Row: New dimension row created for each change. Full history preserved.
Type 3 - Add New Attribute: Adds a column for prior value. Limited history.
Type 4 - Add Mini-Dimension: Rapidly changing attributes moved to separate mini-dimension.
Type 5 - Type 4 + 1: Mini-dimension with outrigger for current value.
Type 6 - Type 1 + 2 + 3: Combined approach with current value column.
Type 7 - Dual Type 1 and 2: Dual foreign keys to both current and historical rows.

ROLE-PLAYING DIMENSIONS

A single dimension can be referenced multiple times in a fact table, each representing a different role. The date dimension may appear as Order Date, Ship Date, and Delivery Date in an orders fact table.

OUTRIGGER DIMENSIONS

A dimension table can contain a reference to another dimension table. These secondary dimension tables are called outrigger dimensions. Use sparingly.

HIERARCHY TECHNIQUES

Fixed-Depth Positional Hierarchies: Predictable hierarchies with a fixed number of levels. Year > Quarter > Month > Day for dates.

Slightly Ragged Variable-Depth Hierarchies: Almost fixed-depth hierarchies with a small number of levels that occasionally differ.

Ragged Variable-Depth Hierarchies: Hierarchies with unpredictable depth. Requires special bridge tables or pathstring attributes.

CONFORMED DIMENSIONS

Conformed dimensions are used across multiple fact tables without modification. A Date dimension shared between Sales and Inventory fact tables is a conformed dimension.

SHRUNKEN DIMENSIONS

Shrunken rollup dimensions are conformed dimensions with a subset of rows and/or columns. Used in aggregate fact tables.

ENTERPRISE BUS MATRIX

Documents the conformed dimensions across all business processes. Essential planning tool for the DW/BI team.""",

        3: """Chapter 3: Retail Sales

The retail sales business process is one of the most fundamental examples in dimensional modeling. This chapter walks through the complete design of a retail point-of-sale (POS) system.

THE RETAIL CASE STUDY

Our hypothetical retailer operates a nationwide chain of grocery stores. The business users need to analyze sales transactions to understand product performance, customer buying patterns, and promotional effectiveness.

STEP 1: SELECT THE BUSINESS PROCESS

We select the point-of-sale retail transaction as our business process. Each swipe of a loyalty card or each item rung up at a cash register represents an atomic event we want to capture.

STEP 2: DECLARE THE GRAIN

The grain is the individual line item on a POS transaction. Each row in our fact table represents one product scanned at the register during a customer visit.

This is the most granular, atomic capture of the business process. We resist the temptation to roll up to the transaction level or the daily level.

STEP 3: IDENTIFY THE DIMENSIONS

The natural dimensions for a POS transaction grain are:
- Date dimension (when the sale occurred)
- Product dimension (what was sold)
- Store dimension (where it was sold)
- Promotion dimension (what promotion was active)
- Cashier dimension (who processed the sale)
- Payment Method dimension (how it was paid)
- Transaction (degenerate dimension - the POS transaction number)

DATE DIMENSION

The date dimension is the most important and universal dimension. It should contain many attributes:
- Date key (surrogate, format: YYYYMMDD)
- Full date description
- Day of week
- Day number in calendar month
- Day number in calendar year
- Fiscal period attributes
- Holiday indicator
- Weekday indicator

Always build a date dimension that spans 10-20 years beyond your current needs.

PRODUCT DIMENSION

The product dimension contains one row per product (SKU). Typical attributes include:
- Product key (surrogate)
- SKU (natural key)
- Product description
- Brand
- Category
- Department
- Package size
- Package type

STORE DIMENSION

The store dimension contains one row per store:
- Store key (surrogate)
- Store number
- Store name
- Address, city, state, zip
- District, region
- Store manager
- Square footage
- Store type
- Open date

STEP 4: IDENTIFY THE FACTS

Facts for the POS transaction grain:
- Sales quantity (additive)
- Regular unit price (non-additive)
- Discount unit price (non-additive)
- Net paid price (non-additive)
- Extended discount amount (additive)
- Extended sales amount (additive)
- Extended cost amount (additive)
- Extended gross profit amount (additive)

PROMOTIONAL ANALYSIS

Promotions are critical for retail analysis. The promotion dimension captures promotional information at the time of sale:
- Temporary price reduction
- Ad promotion type
- Display promotion type
- Coupon promotion type

RETAIL SCHEMA DESIGN

The complete retail star schema includes:
- Central fact table: Retail_Sales_Fact
- Dimensions: Date, Product, Store, Promotion, Cashier, Payment_Method
- Degenerate dimension: POS_Transaction_Number

SLOWLY CHANGING PRODUCTS

Products change over time - packaging changes, brand acquisitions, reformulations. Use SCD Type 2 for meaningful product attribute changes that affect historical analysis.""",

        17: """Chapter 17: ETL Subsystems and Techniques

The extract, transform, and load (ETL) system is the foundation for populating the data warehouse. ETL is often 70-80% of the total effort in a DW/BI project.

ETL OVERVIEW

The ETL system is responsible for:
1. Extracting data from source systems
2. Enforcing data quality standards
3. Conforming dimensions and facts
4. Delivering data to the presentation layer

KIMBALL'S 34 ETL SUBSYSTEMS

Kimball identifies 34 distinct ETL subsystems organized into four stages:

EXTRACTING DATA (Subsystems 1-4)
1. Data Profiling System
2. Change Data Capture System
3. Extract System
4. Audit Dimension Assembler

CLEANING AND CONFORMING DATA (Subsystems 5-14)
5. Error Event Tracker
6. Audit Dimension Assembler
7. Deduplication System
8. Data Conformer
9. Slowly Changing Dimension Manager
10. Surrogate Key Pipeline

DELIVERING DATA (Subsystems 15-25)
15. Fact Table Builder
16. Surrogate Key Lookup
17. Aggregate Builder
18. OLAP Cube Builder

MANAGING THE ETL ENVIRONMENT (Subsystems 26-34)
26. Job Scheduler
27. Backup System
28. Recovery and Restart System
29. Version Control System
30. Version Migration System

CHANGE DATA CAPTURE

Identifying changed source data is one of the most complex ETL challenges. Techniques include:
- Timestamp-based CDC: Use modified timestamps to find changed rows
- Trigger-based CDC: Database triggers fire on INSERT/UPDATE/DELETE
- Log-based CDC: Read database transaction logs
- Snapshot comparison: Compare full snapshots

SLOWLY CHANGING DIMENSION PROCESSING

The ETL system must manage SCD processing:

Type 1 Processing: Simply overwrite the old value. Run UPDATE on the dimension row.

Type 2 Processing:
1. Detect the change
2. Set the expiration date on the old row
3. Insert a new row with a new surrogate key
4. Preserve the durable natural key across both rows

SURROGATE KEY PIPELINE

The surrogate key pipeline looks up the appropriate surrogate key for each incoming fact record. If the dimension row doesn't exist, create it (Type 1) or flag it as an error.

DATA QUALITY

Data quality is a critical ETL responsibility:
- Referential integrity checking
- Range and limit validation
- Uniqueness validation
- Null checking
- Business rule validation

ERROR HANDLING

Every ETL system needs robust error handling:
- Log all errors with full context
- Quarantine bad records for investigation
- Never silently discard records
- Alert operators to threshold breaches

FLAT FILE PROCESSING

Many source systems deliver data as flat files. Best practices:
- Validate record counts and checksums
- Handle different delimiters and quote characters
- Manage file arrival windows
- Archive source files after loading""",
    }

    chapters = []
    for ch in KNOWN_CHAPTERS:
        num = ch["number"]
        content = demo_content.get(num, f"""Chapter {num}: {ch['title']}

This chapter covers {ch['title']} in the context of dimensional modeling for data warehousing.

Key topics in this chapter include:
- Business process selection for {ch['title'].lower()} scenarios
- Grain declaration for this domain
- Dimension identification specific to {ch['title'].lower()} data
- Fact identification and classification
- Industry-specific modeling challenges and solutions
- Draft design exercises for hands-on practice

The Kimball four-step process is applied to real-world scenarios in {ch['title'].lower()},
demonstrating how dimensional modeling principles translate across different industries and
business processes.

Key concepts covered:
- Star schema design for {ch['title'].lower()}
- Surrogate key implementation
- Slowly changing dimensions in this context
- Conformed dimensions across related business processes
- ETL considerations for {ch['title'].lower()} data sources

Note: Run the PDF parser script to load full chapter content from your copy of
The Data Warehouse Toolkit, 3rd Edition.

To load the full PDF content:
  1. Place The_Data_Warehouse_Toolkit_-_Kimball.pdf in the project root
  2. Run: python3 scripts/parse_pdf.py
  3. Restart the app
""")

        chapters.append({
            "number": num,
            "title": ch["title"],
            "content": content,
            "pageStart": (num - 1) * 28,
            "pageEnd": num * 28,
        })

    return chapters


def main():
    # Try real PDF first
    chapters = try_parse_with_pdfplumber()

    # Fall back to demo content
    if not chapters:
        chapters = generate_demo_chapters()

    # Ensure output directory exists
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)

    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(chapters, f, indent=2, ensure_ascii=False)

    print(f"\nSaved {len(chapters)} chapters to: {OUTPUT_PATH}")
    print("\nChapters extracted:")
    for ch in chapters:
        preview = ch["content"][:60].replace("\n", " ")
        print(f"  Ch {ch['number']:2d}: {ch['title'][:50]:<50} ({len(ch['content'])} chars)")


if __name__ == "__main__":
    main()
