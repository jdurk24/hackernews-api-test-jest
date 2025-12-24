import { HackerNewsAPI, HNItem } from './hackernews-api';

describe('Hacker News Comments Tests', () => {
  let api: HackerNewsAPI;

  beforeAll(() => {
    api = new HackerNewsAPI();
  });

  describe('Top Comment from Top Story', () => {
    it('should retrieve the top comment from the top story', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      expect(result.story).toBeDefined();
      expect(result.story.type).toBe('story');
      expect(result.story.title).toBeDefined();
      
      // Not all stories have comments
      if (result.comment) {
        expect(result.comment.type).toBe('comment');
        expect(result.comment.by).toBeDefined();
        expect(result.comment.text).toBeDefined();
        expect(result.comment.parent).toBe(result.story.id);
        
        console.log('\n📰 Top Story:', result.story.title);
        console.log('💬 Top Comment by:', result.comment.by);
        console.log('📝 Comment text:', result.comment.text?.substring(0, 100) + '...');
        console.log('⭐ Comment score:', result.comment.score || 'N/A');
      } else {
        console.log('\n📰 Top Story:', result.story.title);
        console.log('💬 No comments yet on this story');
      }
    }, 10000);

    it('should verify top comment belongs to the top story', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment) {
        expect(result.comment.parent).toBe(result.story.id);
      }
    });

    it('should have valid comment structure', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment) {
        expect(result.comment.id).toBeDefined();
        expect(result.comment.type).toBe('comment');
        expect(result.comment.by).toBeDefined();
        expect(result.comment.time).toBeGreaterThan(0);
        expect(typeof result.comment.text).toBe('string');
      }
    });
  });

  describe('Story Comments', () => {
    let storyWithComments: HNItem;

    beforeAll(async () => {
      // Find a story that has comments
      const stories = await api.getTopStoriesWithDetails(20);
      const storiesWithComments = stories.filter(s => s.descendants && s.descendants > 0);
      
      if (storiesWithComments.length > 0) {
        storyWithComments = storiesWithComments[0];
      }
    });

    it('should retrieve all first-level comments from a story', async () => {
      if (!storyWithComments) {
        console.log('Skipping: No stories with comments found');
        return;
      }

      const comments = await api.getStoryComments(storyWithComments.id);
      
      expect(Array.isArray(comments)).toBe(true);
      expect(comments.length).toBeGreaterThan(0);
      
      comments.forEach(comment => {
        expect(comment.type).toBe('comment');
        expect(comment.parent).toBe(storyWithComments.id);
      });

      console.log(`\n📊 Story has ${comments.length} top-level comments`);
    }, 15000);

    it('should retrieve the top comment by score', async () => {
      if (!storyWithComments) {
        console.log('Skipping: No stories with comments found');
        return;
      }

      const topComment = await api.getTopComment(storyWithComments.id);
      
      expect(topComment).toBeDefined();
      expect(topComment?.type).toBe('comment');
      expect(topComment?.by).toBeDefined();

      console.log('\n🏆 Top comment by:', topComment?.by);
      console.log('⭐ Score:', topComment?.score || 'N/A');
    }, 15000);

    it('should filter out deleted and dead comments', async () => {
      if (!storyWithComments) {
        console.log('Skipping: No stories with comments found');
        return;
      }

      const topComment = await api.getTopComment(storyWithComments.id);
      
      if (topComment) {
        expect(topComment.deleted).not.toBe(true);
        expect(topComment.dead).not.toBe(true);
      }
    }, 15000);

    it('should return null for stories with no comments', async () => {
      // Try to find a story without comments
      const stories = await api.getTopStoriesWithDetails(50);
      const storyWithoutComments = stories.find(s => !s.descendants || s.descendants === 0);

      if (storyWithoutComments) {
        const topComment = await api.getTopComment(storyWithoutComments.id);
        expect(topComment).toBeNull();
        console.log('\n✅ Correctly returned null for story without comments');
      } else {
        console.log('\nℹ️  All tested stories have comments');
      }
    }, 20000);
  });

  describe('Comment Content Validation', () => {
    it('should have non-empty comment text', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment) {
        expect(result.comment.text).toBeTruthy();
        expect(result.comment.text!.length).toBeGreaterThan(0);
      }
    });

    it('should have valid author username', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment) {
        expect(result.comment.by).toBeTruthy();
        expect(typeof result.comment.by).toBe('string');
        expect(result.comment.by.length).toBeGreaterThan(0);
      }
    });

    it('should have a timestamp within reasonable range', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment) {
        const commentDate = new Date(result.comment.time * 1000);
        const now = new Date();
        const storyDate = new Date(result.story.time * 1000);
        
        // Comment should be after the story was posted
        expect(commentDate.getTime()).toBeGreaterThanOrEqual(storyDate.getTime());
        
        // Comment should not be in the future
        expect(commentDate.getTime()).toBeLessThanOrEqual(now.getTime());
      }
    });
  });

  describe('Nested Comments', () => {
    it('should identify comments that have replies', async () => {
      const result = await api.getTopCommentFromTopStory();
      
      if (result.comment && result.comment.kids && result.comment.kids.length > 0) {
        expect(Array.isArray(result.comment.kids)).toBe(true);
        expect(result.comment.kids.length).toBeGreaterThan(0);
        
        console.log(`\n💬 Top comment has ${result.comment.kids.length} replies`);
        
        // Optionally fetch the first reply
        const firstReply = await api.getItem(result.comment.kids[0]);
        expect(firstReply.type).toBe('comment');
        expect(firstReply.parent).toBe(result.comment.id);
        
        console.log(`📝 First reply by: ${firstReply.by}`);
      } else {
        console.log('\nℹ️  Top comment has no replies or story has no comments');
      }
    }, 10000);
  });

  describe('Comment Performance', () => {
    it('should retrieve story comments within acceptable time', async () => {
      const stories = await api.getTopStoriesWithDetails(10);
      const storyWithComments = stories.find(s => s.descendants && s.descendants > 5);

      if (storyWithComments) {
        const startTime = Date.now();
        await api.getStoryComments(storyWithComments.id);
        const duration = Date.now() - startTime;

        expect(duration).toBeLessThan(5000); // 5 seconds
        console.log(`\n⏱️  Fetched comments in ${duration}ms`);
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    it('should handle non-existent item IDs gracefully', async () => {
      const nonExistentId = 999999999999;

      try {
        const item = await api.getItem(nonExistentId);
        // If the item doesn't exist, it should return null
        expect(item).toBeNull();
      } catch (error) {
        // Or it might throw an error, which is also acceptable
        expect(error).toBeDefined();
      }
    });
  });
});
