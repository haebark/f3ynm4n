-- 조회수 인기 글 조회 전용. 기존 조회수·댓글·설정은 변경하지 않습니다.
-- 기존 engagement_private 스키마와 서버 토큰 구성이 있는 환경에 한 번 적용합니다.
BEGIN;
CREATE FUNCTION public.f3_engagement_popular(p_token text, p_limit integer DEFAULT 10)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE cfg engagement_private.config; result jsonb;
BEGIN
  PERFORM engagement_private.assert_server(p_token);
  IF p_limit IS NULL OR p_limit NOT IN (5,10) THEN
    RAISE EXCEPTION 'engagement_invalid';
  END IF;
  SELECT * INTO cfg FROM engagement_private.config WHERE singleton;
  IF NOT cfg.views_enabled THEN RAISE EXCEPTION 'engagement_disabled'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.views DESC,r.created_at DESC,r.id DESC),'[]'::jsonb)
  INTO result FROM (
    SELECT a.id,a.slug,a.title,a.category,a.tag,a.created_at,v.total AS views
    FROM public.articles a
    JOIN engagement_private.view_totals v ON v.article_id=a.id
    WHERE a.published IS TRUE AND a.slug IS NOT NULL AND a.slug<>'' AND v.total>0
    ORDER BY v.total DESC,a.created_at DESC,a.id DESC LIMIT p_limit
  ) r;
  RETURN jsonb_build_object('articles',result,'started_at',cfg.started_at);
END $$;
REVOKE ALL ON FUNCTION public.f3_engagement_popular(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.f3_engagement_popular(text,integer) TO anon;
COMMIT;
