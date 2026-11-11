"""Pydantic schemas for interaction tracking."""

from enum import Enum

from pydantic import BaseModel, Field


class EventType(str, Enum):
    click = "click"
    read_summary = "read_summary"
    visit_source = "visit_source"
    bookmark = "bookmark"
    like = "like"
    dislike = "dislike"


class ClickRequest(BaseModel):
    cluster_id: int
    event_type: EventType = Field(
        ...,
        description="One of: click, visit_source, bookmark, like, dislike",
    )


class ReadRequest(BaseModel):
    cluster_id: int
    dwell_time: int = Field(
        ..., ge=0, description="Seconds spent reading (clamped to 120 on server)"
    )


class VisibilityRequest(BaseModel):
    max_scroll_index: int = Field(
        ...,
        description="The maximum rank position (1-indexed) that the user scrolled to",
    )


class LogRecommendationItem(BaseModel):
    cluster_id: int
    rank_position: int
    final_score: float


class LogRecommendationRequest(BaseModel):
    config_version: str = "v2"
    model_version: str = "v1"
    recommendations: list[LogRecommendationItem]
