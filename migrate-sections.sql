-- =====================================================
-- migrate-sections.sql : أقسام الفيديوهات (شرح / واجب / امتحانات) + مكتبة لكل مجموعة + رفع صور من الطلاب
-- شغّله مرة واحدة في SQL Editor (آمن ومش بيمسح أي بيانات)
-- =====================================================

-- 1) قسم المحتوى
alter table public.content add column if not exists cat text not null default 'lesson';
alter table public.content drop constraint if exists content_cat_check;
alter table public.content add constraint content_cat_check check (cat in ('lesson','homework','exam'));

-- 2) المكتبة: مجموعة + مين رفع
alter table public.library add column if not exists grp text not null default 'all';
alter table public.library drop constraint if exists library_grp_check;
alter table public.library add constraint library_grp_check check (grp in ('all','sat','tue','thu'));
alter table public.library add column if not exists uploader uuid references public.profiles(id) on delete cascade;
alter table public.library add column if not exists by_name text;

-- القراءة: الأدمن بيشوف كله، والطالب بيشوف الي لكل المجموعات + الي لمجموعته بس
drop policy if exists "library read" on public.library;
create policy "library read" on public.library for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and not p.blocked and (library.grp = 'all' or library.grp = p.grp)
    )
  );

-- الطالب يضيف صور لمجموعته بس
drop policy if exists "library student insert" on public.library;
create policy "library student insert" on public.library for insert to authenticated
  with check (
    uploader = auth.uid()
    and mime like 'image/%'
    and file_path like 'libu/' || auth.uid()::text || '/%'
    and grp = (select p.grp from public.profiles p where p.id = auth.uid() and not p.blocked)
  );
-- الطالب يمسح صوره هو بس
drop policy if exists "library student delete" on public.library;
create policy "library student delete" on public.library for delete to authenticated
  using (uploader = auth.uid());

-- التخزين: قراءة ملفات المكتبة حسب المجموعة
drop policy if exists "library files read" on storage.objects;
create policy "library files read" on storage.objects for select to authenticated
  using (
    bucket_id = 'content' and exists (
      select 1 from public.library l join public.profiles p on p.id = auth.uid()
      where l.file_path = storage.objects.name and not p.blocked and (l.grp = 'all' or l.grp = p.grp)
    )
  );
-- الطالب يرفع صور في فولدره بس (libu/<id>/...) وبامتدادات صور فقط
drop policy if exists "library student upload" on storage.objects;
create policy "library student upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'content'
    and (storage.foldername(name))[1] = 'libu'
    and (storage.foldername(name))[2] = auth.uid()::text
    and lower(name) ~ '\.(jpe?g|png|webp)$'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and not p.blocked)
  );
drop policy if exists "library student remove" on storage.objects;
create policy "library student remove" on storage.objects for delete to authenticated
  using (bucket_id = 'content' and (storage.foldername(name))[1] = 'libu' and (storage.foldername(name))[2] = auth.uid()::text);
