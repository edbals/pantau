-- Submission flow fixes:
--  * photos are tied to the subtask they evidence (enforces "Foto wajib")
--  * unit status moves to pending_review via trigger (pengawas cannot UPDATE units under RLS)
--  * progress/status trigger is SECURITY DEFINER and derives status from real data,
--    so a denial re-opens the stage (denied submissions never count as approved)

ALTER TABLE submission_photos ADD COLUMN IF NOT EXISTS subtask_number INTEGER;

CREATE OR REPLACE FUNCTION trigger_submission_inserted()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE units SET status = 'pending_review' WHERE id = NEW.unit_id AND status <> 'completed';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS submissions_mark_pending ON submissions;
CREATE TRIGGER submissions_mark_pending
  AFTER INSERT ON submissions
  FOR EACH ROW EXECUTE FUNCTION trigger_submission_inserted();

CREATE OR REPLACE FUNCTION trigger_update_unit_progress()
RETURNS TRIGGER AS $$
DECLARE
  v_progress NUMERIC;
  v_pending  BOOLEAN;
BEGIN
  v_progress := compute_unit_progress(NEW.unit_id);
  SELECT EXISTS (
    SELECT 1 FROM submissions WHERE unit_id = NEW.unit_id AND review_decision IS NULL
  ) INTO v_pending;

  UPDATE units
  SET
    progress_pct = v_progress,
    status = CASE
      WHEN v_progress >= 100 THEN 'completed'
      WHEN v_pending THEN 'pending_review'
      ELSE 'in_progress'
    END
  WHERE id = NEW.unit_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
