import * as fs from 'fs/promises';
import * as path from 'path';
import { app } from 'electron';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: Message[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: number;
}

export class HistoryManager {
  private historyPath: string;
  private conversations: Conversation[] = [];

  constructor() {
    this.historyPath = '';
  }

  async init() {
    this.historyPath = path.join(app.getPath('userData'), 'history.json');
    await this.load();
  }

  private async load() {
    try {
      const data = await fs.readFile(this.historyPath, 'utf-8');
      this.conversations = JSON.parse(data);
    } catch (e) {
      this.conversations = [];
    }
  }

  private async save() {
    await fs.writeFile(this.historyPath, JSON.stringify(this.conversations, null, 2));
  }

  getHistorySummaries(): ConversationSummary[] {
    return this.conversations
      .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  getConversationById(id: string): Conversation | undefined {
    return this.conversations.find(c => c.id === id);
  }

  async saveConversation(conversation: Conversation) {
    const index = this.conversations.findIndex(c => c.id === conversation.id);
    if (index !== -1) {
      this.conversations[index] = conversation;
    } else {
      this.conversations.push(conversation);
    }
    await this.save();
  }

  async deleteConversation(id: string) {
    this.conversations = this.conversations.filter(c => c.id !== id);
    await this.save();
  }

  async clearAll() {
    this.conversations = [];
    await this.save();
  }
}
