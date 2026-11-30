-- 0025_set_workshop_profile_photo: elige la foto de perfil del taller entre las ya subidas (CU-07).
-- Requiere 0005, 0020. La anterior foto de perfil pasa a `work`; no se sube ni borra nada de Storage.

create or replace function public.set_workshop_profile_photo(p_photo_id uuid)
returns public.workshop_photos
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_foto public.workshop_photos;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_photo_id is null then
    raise exception 'invalid_input';
  end if;

  select f.* into v_foto
    from public.workshop_photos f
   where f.id = p_photo_id;
  if not found then
    raise exception 'not_found';
  end if;
  if not private.can_manage_workshop_photos(v_foto.workshop_id) then
    raise exception 'forbidden';
  end if;

  -- Serializa el swap por taller: dos promociones simultáneas no dejan dos perfiles ni ninguno.
  perform pg_advisory_xact_lock(hashtextextended(v_foto.workshop_id::text, 0));

  -- Primero libera el índice único workshop_photos_one_profile; el trigger de 10 `work` es solo de INSERT.
  update public.workshop_photos f
     set kind = 'work'
   where f.workshop_id = v_foto.workshop_id
     and f.kind = 'profile'
     and f.id <> p_photo_id;

  -- Si ya era la foto de perfil, el update es un no-op: la operación es idempotente.
  update public.workshop_photos f
     set kind = 'profile'
   where f.id = p_photo_id
   returning * into v_foto;
  if not found then
    raise exception 'not_found';
  end if;

  return v_foto;
end;
$$;

-- No se otorga UPDATE(kind) directo (0005:45-48): authenticated solo cambia el perfil mediante esta función.
revoke all on function public.set_workshop_profile_photo(uuid) from public, anon;
grant execute on function public.set_workshop_profile_photo(uuid) to authenticated;
