import {
  ConceptNode,
  Relationship,
  KnowledgeGraph as IKnowledgeGraph,
  KnowledgeGraphData,
  KnowledgeGraphDataSchema,
  RelationType,
} from '../types/graph.types';

export class KnowledgeGraph implements IKnowledgeGraph {
  public nodes: Map<string, ConceptNode>;
  public edges: Relationship[];
  public metadata: {
    domain: string;
    version: string;
    createdAt: Date;
  };

  constructor(data: KnowledgeGraphData) {
    // Validate data with Zod
    const validated = KnowledgeGraphDataSchema.parse(data);

    // Build node map
    this.nodes = new Map();
    for (const node of validated.nodes) {
      this.nodes.set(node.id, node);
    }

    this.edges = validated.edges;
    this.metadata = {
      domain: validated.metadata.domain,
      version: validated.metadata.version,
      createdAt: new Date(validated.metadata.createdAt),
    };
  }

  /**
   * Get a specific node by ID
   */
  getNode(id: string): ConceptNode | undefined {
    return this.nodes.get(id);
  }

  /**
   * Get all nodes as an array
   */
  getNodes(): ConceptNode[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Get prerequisite nodes for a given node
   */
  getPrerequisites(nodeId: string): ConceptNode[] {
    const node = this.nodes.get(nodeId);
    if (!node) return [];

    return node.suggestedPrereqs
      .map(prereqId => this.nodes.get(prereqId))
      .filter((n): n is ConceptNode => n !== undefined);
  }

  /**
   * Get descendant nodes (nodes that this leads to)
   */
  getDescendants(nodeId: string): ConceptNode[] {
    const node = this.nodes.get(nodeId);
    if (!node) return [];

    return node.leadsTo
      .map(descId => this.nodes.get(descId))
      .filter((n): n is ConceptNode => n !== undefined);
  }

  /**
   * Get related nodes by edge type
   */
  getRelatedNodes(nodeId: string, type?: RelationType): ConceptNode[] {
    const relatedIds = this.edges
      .filter(edge => {
        const matchesNode = edge.from === nodeId || edge.to === nodeId;
        const matchesType = !type || edge.type === type;
        return matchesNode && matchesType;
      })
      .map(edge => (edge.from === nodeId ? edge.to : edge.from));

    return relatedIds
      .map(id => this.nodes.get(id))
      .filter((n): n is ConceptNode => n !== undefined);
  }

  /**
   * Get all outgoing edges from a node
   */
  getOutgoingEdges(nodeId: string): Relationship[] {
    return this.edges.filter(edge => edge.from === nodeId);
  }

  /**
   * Get all incoming edges to a node
   */
  getIncomingEdges(nodeId: string): Relationship[] {
    return this.edges.filter(edge => edge.to === nodeId);
  }

  /**
   * Get nodes by difficulty level
   */
  getNodesByDifficulty(difficulty: number): ConceptNode[] {
    return this.getNodes().filter(node => node.difficulty === difficulty);
  }

  /**
   * Get nodes by WBE relevance
   */
  getNodesByWBERelevance(relevance: 'core' | 'supporting' | 'advanced'): ConceptNode[] {
    return this.getNodes().filter(node => node.wbeRelevance === relevance);
  }

  /**
   * Get all skills from a concept node
   */
  getSkillsForConcept(nodeId: string): string[] {
    const node = this.nodes.get(nodeId);
    return node?.resources.exercises || [];
  }

  /**
   * Find concept node(s) that contain a specific skill
   */
  findConceptsForSkill(skillId: string): ConceptNode[] {
    return this.getNodes().filter(node =>
      node.resources.exercises.includes(skillId)
    );
  }

  /**
   * Check if a direct prerequisite relationship exists
   */
  isPrerequisite(prereqId: string, nodeId: string): boolean {
    return this.edges.some(
      edge =>
        edge.from === prereqId &&
        edge.to === nodeId &&
        edge.type === 'prerequisite'
    );
  }

  /**
   * Get the strength of a relationship between two nodes
   */
  getRelationshipStrength(fromId: string, toId: string): number | null {
    const edge = this.edges.find(
      e => e.from === fromId && e.to === toId
    );
    return edge ? edge.strength : null;
  }

  /**
   * Load graph from JSON file
   */
  static async loadFromFile(filePath: string): Promise<KnowledgeGraph> {
    const fs = await import('fs/promises');
    const data = await fs.readFile(filePath, 'utf-8');
    const json = JSON.parse(data);
    return new KnowledgeGraph(json);
  }
}
