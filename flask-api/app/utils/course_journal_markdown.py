import hashlib
import html
import re

import bleach
import frontmatter

from markdown_it import MarkdownIt


markdown_renderer = (
    MarkdownIt(
        "commonmark",
        {
            "html": False,
            "linkify": True,
            "typographer": True,
        },
    )
    .enable("table")
    .enable("strikethrough")
)


ALLOWED_TAGS = [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "br",
    "hr",
    "ul",
    "ol",
    "li",
    "strong",
    "em",
    "blockquote",
    "code",
    "pre",
    "a",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
]

ALLOWED_ATTRIBUTES = {
    "a": [
        "href",
        "title",
        "target",
        "rel",
    ],
}


CATEGORY_HEADINGS = {
    "grammar": "grammar",
    "speaking practice": "speaking",
    "reading practice": "reading",
    "listening practice": "listening",
    "writing practice": "writing",
    "homework": "homework",
    "vocabulary notes": "vocabulary",
}


def render_markdown(markdown_content):
    raw_html = markdown_renderer.render(
        markdown_content or "",
    )

    return bleach.clean(
        raw_html,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        protocols=["http", "https", "mailto"],
        strip=True,
    )


def markdown_to_plain_text(markdown_content):
    rendered = render_markdown(markdown_content)

    text = re.sub(r"<[^>]+>", " ", rendered)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def create_excerpt(markdown_content, limit=220):
    text = markdown_to_plain_text(markdown_content)

    if len(text) <= limit:
        return text

    return f"{text[:limit].rstrip()}…"


def detect_practice_categories(markdown_content):
    categories = []

    heading_pattern = re.compile(
        r"^#{1,6}\s+(.+?)\s*$",
        re.MULTILINE,
    )

    headings = heading_pattern.findall(
        markdown_content or "",
    )

    for heading in headings:
        normalized = heading.strip().lower()

        category = CATEGORY_HEADINGS.get(normalized)

        if category and category not in categories:
            categories.append(category)

    return categories


def calculate_content_hash(markdown_content):
    normalized = (markdown_content or "").strip()

    return hashlib.sha256(
        normalized.encode("utf-8"),
    ).hexdigest()


import frontmatter


def parse_markdown_document(file_content):
    document = frontmatter.loads(file_content)

    return {
        "metadata": dict(document.metadata),
        "markdown_content": document.content,
    }


def create_markdown_document(
    metadata,
    markdown_content,
):
    document = frontmatter.Post(
        markdown_content.strip(),
        **metadata,
    )

    return frontmatter.dumps(document)