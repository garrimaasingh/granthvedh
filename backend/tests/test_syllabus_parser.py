from app.services.syllabus_parser import parse_pages, split_topics

SAMPLE_PAGES = [
    {
        "page": 1,
        "method": "text",
        "text": (
            "RAJIV GANDHI PROUDYOGIKI VISHWAVIDYALAYA\n"
            "Information Technology, V-Semester\n"
            "IT501 - Operating System\n"
            "Course Objectives\n"
            "- Learn concepts of operating systems\n"
            "Unit I\n"
            "Introduction to Operating Systems, Types of operating systems, System Calls.\n"
            "Unit II\n"
            "CPU scheduling, Scheduling algorithms (FCFS, SJF), Semaphores.\n"
            "References:\n"
            "1. Silberschatz, Operating System, Wiley\n"
            "IT502 - Computer Networks\n"
            "Unit I\n"
            "OSI reference model, TCP/IP model.\n"
        ),
    }
]


def test_parse_pages_detects_sections_units_and_topics():
    sections = parse_pages(SAMPLE_PAGES)

    assert [section.title for section in sections] == [
        "IT-501 · Operating System",
        "IT-502 · Computer Networks",
    ]
    os_section = sections[0]
    assert [unit.number for unit in os_section.units] == [1, 2]
    assert "Introduction to Operating Systems" in os_section.units[0].topics
    assert "Scheduling algorithms (FCFS, SJF)" in os_section.units[1].topics
    # References after the last unit must not leak into it.
    assert all("Silberschatz" not in topic for topic in os_section.units[1].topics)


def test_parse_pages_handles_elective_headings():
    pages = [
        {
            "page": 1,
            "method": "text",
            "text": (
                "Departmental Elective IT-503 (A) Theory of Computation\n"
                "UNIT -I:\n"
                "Finite automata, DFA and NFA.\n"
            ),
        }
    ]

    sections = parse_pages(pages)

    assert sections[0].title == "Departmental Elective IT-503 (A) · Theory of Computation"
    assert sections[0].units[0].number == 1


def test_split_topics_preserves_parenthesised_lists():
    assert split_topics("Memory (RAM, ROM), Paging; Segmentation") == [
        "Memory (RAM, ROM)",
        "Paging",
        "Segmentation",
    ]


def test_parse_pages_handles_empty_documents():
    assert parse_pages([]) == []
