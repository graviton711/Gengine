import * as fs from 'fs/promises';
import * as path from 'path';
import { app } from 'electron';

export interface Memory {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    type: 'episodic' | 'semantic';
    timestamp: number;
    importance: number;
  };
}

export class MemoryManager {
  private memories: Memory[] = [];
  private memoryPath: string;
  private apiEndpoint: string;
  private apiToken: string;

  constructor() {
    this.memoryPath = path.join(app.getPath('userData'), 'memories.json');
    this.apiEndpoint = process.env.AI_API_ENDPOINT || 'https://gemini-multiple-key.vercel.app/v1';
    this.apiToken = process.env.AI_API_TOKEN || '';
    if (!this.apiToken) {
      console.warn('WARNING: AI_API_TOKEN is not set. Memory system will not function correctly.');
    }
  }

  async init() {
    await this.load();
  }

  private async load() {
    try {
      const data = await fs.readFile(this.memoryPath, 'utf-8');
      this.memories = JSON.parse(data);
    } catch (e) {
      this.memories = [];
    }
  }

  private async save() {
    await fs.writeFile(this.memoryPath, JSON.stringify(this.memories, null, 2));
  }

  async getEmbedding(text: string): Promise<number[]> {
    if (!this.apiToken) throw new Error('API_TOKEN_MISSING');
    
    try {
      const response = await fetch(`${this.apiEndpoint}/embeddings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiToken}`
        },
        body: JSON.stringify({
          model: 'gemini-embedding-2-preview',
          content: { parts: [{ text }] }
        })
      });

      if (!response.ok) {
        throw new Error(`Embedding API error: ${response.status}`);
      }

      const data = await response.json();
      if (!data.embedding || !data.embedding.values) {
        throw new Error('INVALID_EMBEDDING_RESPONSE');
      }
      return data.embedding.values;
    } catch (error: any) {
      console.error('Embedding failed:', error.message);
      throw error; // Essential: Throw so caller knows to skip search/add
    }
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
    return magnitude === 0 ? 0 : dotProduct / magnitude;
  }

  async search(query: string, topK: number = 5): Promise<Memory[]> {
    if (this.memories.length === 0) return [];
    
    try {
      const queryEmbedding = await this.getEmbedding(query);
      const results = this.memories.map(m => ({
        memory: m,
        score: this.cosineSimilarity(queryEmbedding, m.embedding)
      }));

      return results
        .sort((a, b) => b.score - a.score)
        .slice(0, topK)
        .filter(r => r.score > 0.75) // Slightly stricter threshold for better precision
        .map(r => r.memory);
    } catch (e) {
      return []; // Silently return empty on failure
    }
  }

  async addMemory(content: string, type: 'episodic' | 'semantic' = 'semantic') {
    if (!content || content.trim().length < 3) return;

    try {
      // SOTA Logic: Semantic Deduplication
      // If we already have a memory with > 0.9 similarity, don't add
      const embedding = await this.getEmbedding(content);
      
      const similarities = this.memories.map(m => this.cosineSimilarity(embedding, m.embedding));
      const maxSimilarity = similarities.length > 0 ? Math.max(...similarities) : 0;
      
      if (maxSimilarity > 0.92) {
        console.log(`Skipping redundant memory: "${content.slice(0, 30)}..." (Similarity: ${maxSimilarity.toFixed(4)})`);
        return;
      }

      const memory: Memory = {
        id: Date.now().toString(),
        content,
        embedding,
        metadata: {
          type,
          timestamp: Date.now(),
          importance: 1
        }
      };

      this.memories.push(memory);
      await this.save();
    } catch (e) {
      console.error('Failed to add memory:', e);
    }
  }

  async clear() {
    this.memories = [];
    await this.save();
  }
}
