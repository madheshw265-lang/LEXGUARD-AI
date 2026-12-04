from datetime import datetime, timezone
from typing import Any, TypedDict
from langgraph.graph import END, START, StateGraph

from app.agents.analysis_agent import RegulatoryAnalysisAgent
from app.agents.architecture_agent import ArchitectureEngineeringAgent
from app.agents.conflict_agent import ConflictDetectionAgent
from app.agents.retrieval_agent import LegalRetrievalAgent
from app.agents.validation_agent import ComplianceValidationAgent


class PipelineState(TypedDict):
    feature: dict[str, Any]
    sections_by_source_id: dict[str, dict[str, Any]]
    retrieved_sections: list[dict[str, Any]]
    obligations: list[dict[str, Any]]
    conflicts: list[dict[str, Any]]
    architecture: dict[str, Any]
    validation_result: dict[str, Any]
    ai_mode: str
    retry_count: int
    workflow_trace: list[dict[str, Any]]


retrieval_agent = LegalRetrievalAgent()
analysis_agent = RegulatoryAnalysisAgent()
conflict_agent = ConflictDetectionAgent()
architecture_agent = ArchitectureEngineeringAgent()
validation_agent = ComplianceValidationAgent()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def node_retrieve(state: PipelineState) -> dict[str, Any]:
    retrieved = retrieval_agent.run(state["feature"])
    trace = list(state["workflow_trace"])
    trace.append(
        {
            "agent": retrieval_agent.name,
            "status": "PASS" if retrieved else "INSUFFICIENT EVIDENCE",
            "summary": f"Retrieved {len(retrieved)} statutory sections from FAISS corpus.",
            "timestamp": _now(),
        }
    )
    return {"retrieved_sections": retrieved, "workflow_trace": trace}


def node_analyze(state: PipelineState) -> dict[str, Any]:
    obs, ai_mode = analysis_agent.run(state["feature"], state["retrieved_sections"])
    trace = list(state["workflow_trace"])
    trace.append(
        {
            "agent": analysis_agent.name,
            "status": "PASS" if obs else "INSUFFICIENT EVIDENCE",
            "summary": f"Extracted {len(obs)} structured obligations ({ai_mode}).",
            "timestamp": _now(),
        }
    )
    return {"obligations": obs, "ai_mode": ai_mode, "workflow_trace": trace}


def node_conflicts(state: PipelineState) -> dict[str, Any]:
    confs = conflict_agent.run(state["obligations"], state["feature"])
    trace = list(state["workflow_trace"])
    trace.append(
        {
            "agent": conflict_agent.name,
            "status": "PASS",
            "summary": f"Detected {len(confs)} cross-framework conflicts/tensions.",
            "timestamp": _now(),
        }
    )
    return {"conflicts": confs, "workflow_trace": trace}


def node_architecture(state: PipelineState) -> dict[str, Any]:
    arch = architecture_agent.run(state["feature"], state["obligations"], state["conflicts"])
    trace = list(state["workflow_trace"])
    trace.append(
        {
            "agent": architecture_agent.name,
            "status": "PASS",
            "summary": f"Engineered {len(arch['components'])} architecture components.",
            "timestamp": _now(),
        }
    )
    return {"architecture": arch, "workflow_trace": trace}


def node_validate(state: PipelineState) -> dict[str, Any]:
    val = validation_agent.run(
        obligations=state["obligations"],
        conflicts=state["conflicts"],
        architecture=state["architecture"],
        feature=state["feature"],
        sections_by_source_id=state["sections_by_source_id"],
    )
    trace = list(state["workflow_trace"])
    trace.append(
        {
            "agent": validation_agent.name,
            "status": val["validation_status"],
            "summary": (
                f"Validation: {val['validation_status']} "
                f"(rejected={val['rejected_count']}, rights_violations={len(val['architecture']['rights_violations'])})."
            ),
            "timestamp": _now(),
        }
    )
    return {
        "validation_result": val,
        "obligations": val["verified_obligations"],
        "conflicts": val["verified_conflicts"],
        "architecture": val["architecture"],
        "retry_count": state["retry_count"] + 1,
        "workflow_trace": trace,
    }


def route_after_validation(state: PipelineState) -> str:
    val = state["validation_result"]
    if val["rejected_count"] > 0 and state["retry_count"] < 2:
        return "reanalyze"
    return "done"


def build_lexguard_graph():
    graph = StateGraph(PipelineState)
    graph.add_node("retrieve", node_retrieve)
    graph.add_node("analyze", node_analyze)
    graph.add_node("conflicts", node_conflicts)
    graph.add_node("architecture", node_architecture)
    graph.add_node("validate", node_validate)

    graph.add_edge(START, "retrieve")
    graph.add_edge("retrieve", "analyze")
    graph.add_edge("analyze", "conflicts")
    graph.add_edge("conflicts", "architecture")
    graph.add_edge("architecture", "validate")
    graph.add_conditional_edges(
        "validate",
        route_after_validation,
        {"reanalyze": "analyze", "done": END},
    )
    return graph.compile()


lexguard_graph = build_lexguard_graph()
