import axios, { AxiosInstance } from 'axios';

// Hacker News API Types
export interface HNItem {
  id: number;
  deleted?: boolean;
  type: 'job' | 'story' | 'comment' | 'poll' | 'pollopt';
  by: string;
  time: number;
  text?: string;
  dead?: boolean;
  parent?: number;
  poll?: number;
  kids?: number[];
  url?: string;
  score?: number;
  title?: string;
  parts?: number[];
  descendants?: number;
}

export interface HNUser {
  id: string;
  created: number;
  karma: number;
  about?: string;
  submitted?: number[];
}

export class HackerNewsAPI {
  private client: AxiosInstance;
  private baseURL = 'https://hacker-news.firebaseio.com/v0';

  constructor() {
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Get up to 500 top story IDs
   */
  async getTopStories(): Promise<number[]> {
    const response = await this.client.get<number[]>('/topstories.json');
    return response.data;
  }

  /**
   * Get up to 500 new story IDs
   */
  async getNewStories(): Promise<number[]> {
    const response = await this.client.get<number[]>('/newstories.json');
    return response.data;
  }

  /**
   * Get up to 200 best story IDs
   */
  async getBestStories(): Promise<number[]> {
    const response = await this.client.get<number[]>('/beststories.json');
    return response.data;
  }

  /**
   * Get a specific item by ID
   */
  async getItem(id: number): Promise<HNItem> {
    const response = await this.client.get<HNItem>(`/item/${id}.json`);
    return response.data;
  }

  /**
   * Get a user's profile
   */
  async getUser(username: string): Promise<HNUser> {
    const response = await this.client.get<HNUser>(`/user/${username}.json`);
    return response.data;
  }

  /**
   * Get the max item ID
   */
  async getMaxItemId(): Promise<number> {
    const response = await this.client.get<number>('/maxitem.json');
    return response.data;
  }

  /**
   * Helper: Get multiple items in parallel
   */
  async getItems(ids: number[]): Promise<HNItem[]> {
    const promises = ids.map(id => this.getItem(id));
    return Promise.all(promises);
  }

  /**
   * Helper: Get top N stories with full details
   */
  async getTopStoriesWithDetails(count: number = 10): Promise<HNItem[]> {
    const storyIds = await this.getTopStories();
    const topIds = storyIds.slice(0, count);
    return this.getItems(topIds);
  }

  /**
   * Helper: Get all comments for a story (first level only)
   */
  async getStoryComments(storyId: number): Promise<HNItem[]> {
    const story = await this.getItem(storyId);
    
    if (!story.kids || story.kids.length === 0) {
      return [];
    }
    
    return this.getItems(story.kids);
  }

  /**
   * Helper: Get the top comment from a story (by score)
   */
  async getTopComment(storyId: number): Promise<HNItem | null> {
    const comments = await this.getStoryComments(storyId);
    
    if (comments.length === 0) {
      return null;
    }
    
    // Filter out deleted/dead comments
    const validComments = comments.filter(c => !c.deleted && !c.dead);
    
    if (validComments.length === 0) {
      return null;
    }
    
    // Sort by score (if available) and return the top one
    // Note: Not all comments have scores
    const sortedComments = validComments.sort((a, b) => {
      const scoreA = a.score || 0;
      const scoreB = b.score || 0;
      return scoreB - scoreA;
    });
    
    return sortedComments[0];
  }

  /**
   * Helper: Get top comment from the top story
   */
  async getTopCommentFromTopStory(): Promise<{ story: HNItem; comment: HNItem | null }> {
    const topStoryIds = await this.getTopStories();
    const topStory = await this.getItem(topStoryIds[0]);
    const topComment = await this.getTopComment(topStory.id);
    
    return { story: topStory, comment: topComment };
  }
}
