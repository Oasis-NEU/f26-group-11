-- Downvotes: a vote row now carries +1 or -1. Existing rows were upvotes.
ALTER TABLE public.post_votes
  ADD COLUMN value SMALLINT NOT NULL DEFAULT 1 CHECK (value IN (-1, 1));

-- Lets the UI show "edited" on posts, matching comments.updated_at.
ALTER TABLE public.posts
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE TRIGGER posts_touch_updated_at BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();