alter table ba.tht add column if not exists hoort text, add column if not exists nd text;
notify pgrst, 'reload schema';
