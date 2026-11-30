"""Unit tests for EvidenceStorageService and EnvironmentEvidenceResolver."""

import os
from pathlib import Path
from unittest.mock import patch

import pytest
from evidence_service import (
    CaptureTiming,
    EnvironmentEvidenceResolver,
    EvidenceStatus,
    EvidenceStorageService,
    FailureEvidenceMetadata,
    StorageMode,
    _create_minimal_valid_png,
)


def test_minimal_png_generation():
    png = _create_minimal_valid_png(50, 50, (10, 20, 30))
    assert png.startswith(b"\x89PNG\r\n\x1a\n")
    assert b"IEND" in png
    assert len(png) > 50


def test_detect_environment_kubernetes(monkeypatch):
    monkeypatch.setenv("KUBERNETES_SERVICE_HOST", "10.96.0.1")
    assert EnvironmentEvidenceResolver.detect_environment() == "kubernetes"
    assert EnvironmentEvidenceResolver.is_headless() is True


def test_detect_environment_cloud(monkeypatch):
    monkeypatch.delenv("KUBERNETES_SERVICE_HOST", raising=False)
    monkeypatch.setenv("AWS_LAMBDA_FUNCTION_NAME", "flow-worker")
    assert EnvironmentEvidenceResolver.detect_environment() == "cloud_worker"
    assert EnvironmentEvidenceResolver.is_headless() is True


def test_headless_worker_returns_unavailable_without_exception(tmp_path, monkeypatch):
    monkeypatch.setenv("KUBERNETES_SERVICE_HOST", "10.0.0.1")
    monkeypatch.setenv("ARCHITECTIQ_EVIDENCE_PVC", str(tmp_path))

    result = EvidenceStorageService.capture_failure_screenshot(
        execution_id="run-12345",
        activity_id="act-fail-step",
        error_policy={"capture_screenshot": True, "screenshot_folder": "${Global.ScreenshotFolder}"},
    )

    assert result.status == EvidenceStatus.EVIDENCE_UNAVAILABLE
    assert "HEADLESS_ENVIRONMENT_NO_DESKTOP" in (result.unavailable_reason or "")
    assert result.original_failure_preserved is True


def test_browser_session_capture_in_headless_worker(tmp_path, monkeypatch):
    monkeypatch.setenv("KUBERNETES_SERVICE_HOST", "10.0.0.1")
    monkeypatch.setenv("ARCHITECTIQ_EVIDENCE_PVC", str(tmp_path))

    mock_png = _create_minimal_valid_png(100, 100)
    result = EvidenceStorageService.capture_failure_screenshot(
        execution_id="run-12345",
        activity_id="act-fail-step",
        browser_session_screenshot=mock_png,
        error_policy={"capture_screenshot": True, "screenshot_folder": "failureEvidence"},
    )

    assert result.status == EvidenceStatus.CAPTURED
    assert result.file_size_bytes == len(mock_png)
    assert result.sha256_hash is not None
    assert result.physical_path is not None
    assert Path(result.physical_path).exists()


def test_capture_failure_never_replaces_original_exception():
    with patch("evidence_service.EnvironmentEvidenceResolver.resolve_destination", side_effect=PermissionError("Mock disk locked")):
        result = EvidenceStorageService.capture_failure_screenshot(
            execution_id="run-err",
            activity_id="act-err",
            error_policy={"capture_screenshot": True},
        )
        assert result.status == EvidenceStatus.CAPTURE_FAILED
        assert "Mock disk locked" in (result.unavailable_reason or "")
        assert result.original_failure_preserved is True
