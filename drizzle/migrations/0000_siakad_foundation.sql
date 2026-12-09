CREATE TYPE public.app_role AS ENUM ('admin','guru','siswa');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
CREATE INDEX user_roles_user_idx ON public.user_roles(user_id);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)), NEW.email);
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'siswa');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  semester text NOT NULL DEFAULT 'Ganjil',
  start_date date,
  end_date date,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Wajib',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  nip text,
  full_name text NOT NULL,
  gender text NOT NULL DEFAULT 'L',
  phone text,
  subject_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX teachers_user_idx ON public.teachers(user_id);
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  grade_level int NOT NULL DEFAULT 7,
  homeroom_teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX classes_teacher_idx ON public.classes(homeroom_teacher_id);
CREATE INDEX classes_year_idx ON public.classes(academic_year_id);
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  nis text NOT NULL UNIQUE,
  nisn text,
  full_name text NOT NULL,
  gender text NOT NULL DEFAULT 'L',
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  birth_date date,
  parent_name text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX students_class_idx ON public.students(class_id);
CREATE INDEX students_user_idx ON public.students(user_id);
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'hadir',
  UNIQUE (student_id, date)
);
CREATE INDEX attendance_date_idx ON public.attendance(date);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.academic_years, public.subjects, public.teachers, public.classes, public.students, public.attendance TO authenticated;
GRANT ALL ON public.academic_years, public.subjects, public.teachers, public.classes, public.students, public.attendance TO service_role;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read years" ON public.academic_years FOR SELECT TO authenticated USING (true);
CREATE POLICY "read subjects" ON public.subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "read classes" ON public.classes FOR SELECT TO authenticated USING (true);
CREATE POLICY "read teachers" ON public.teachers FOR SELECT TO authenticated USING (true);
CREATE POLICY "read students" ON public.students FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'guru') OR user_id = auth.uid());
CREATE POLICY "read attendance" ON public.attendance FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'guru') OR EXISTS (SELECT 1 FROM public.students s WHERE s.id = student_id AND s.user_id = auth.uid()));
CREATE POLICY "admin years" ON public.academic_years FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin subjects" ON public.subjects FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin teachers" ON public.teachers FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin classes" ON public.classes FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin students" ON public.students FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin attendance" ON public.attendance FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Data contoh
INSERT INTO public.academic_years (id, name, semester, start_date, end_date, is_active) VALUES
 ('10000000-0000-0000-0000-000000000001','2025/2026','Ganjil','2025-07-14','2025-12-19',false),
 ('10000000-0000-0000-0000-000000000002','2025/2026','Genap','2026-01-05','2026-06-19',false),
 ('10000000-0000-0000-0000-000000000003','2026/2027','Ganjil','2026-07-13','2026-12-18',true);

INSERT INTO public.subjects (id, code, name, category) VALUES
 ('20000000-0000-0000-0000-000000000001','MTK','Matematika','Wajib'),
 ('20000000-0000-0000-0000-000000000002','BIN','Bahasa Indonesia','Wajib'),
 ('20000000-0000-0000-0000-000000000003','BIG','Bahasa Inggris','Wajib'),
 ('20000000-0000-0000-0000-000000000004','IPA','Ilmu Pengetahuan Alam','Wajib'),
 ('20000000-0000-0000-0000-000000000005','IPS','Ilmu Pengetahuan Sosial','Wajib'),
 ('20000000-0000-0000-0000-000000000006','PAI','Pendidikan Agama Islam','Wajib'),
 ('20000000-0000-0000-0000-000000000007','PJOK','Pendidikan Jasmani','Wajib'),
 ('20000000-0000-0000-0000-000000000008','SBD','Seni Budaya','Muatan Lokal');

INSERT INTO public.teachers (id, nip, full_name, gender, phone, subject_ids) VALUES
 ('30000000-0000-0000-0000-000000000001','198503122010011001','Budi Santoso, S.Pd.','L','081234567801','{20000000-0000-0000-0000-000000000001}'),
 ('30000000-0000-0000-0000-000000000002','198707082011012002','Siti Aminah, S.Pd.','P','081234567802','{20000000-0000-0000-0000-000000000002}'),
 ('30000000-0000-0000-0000-000000000003','199001152015031003','Ahmad Fauzi, M.Pd.','L','081234567803','{20000000-0000-0000-0000-000000000003}'),
 ('30000000-0000-0000-0000-000000000004','198811202012012004','Dewi Lestari, S.Si.','P','081234567804','{20000000-0000-0000-0000-000000000004}'),
 ('30000000-0000-0000-0000-000000000005','198602282009011005','Rudi Hartono, S.Pd.','L','081234567805','{20000000-0000-0000-0000-000000000005,20000000-0000-0000-0000-000000000008}'),
 ('30000000-0000-0000-0000-000000000006','199204102019032006','Nur Halimah, S.Ag.','P','081234567806','{20000000-0000-0000-0000-000000000006}'),
 ('30000000-0000-0000-0000-000000000007','199109052018011007','Eko Prasetyo, S.Or.','L','081234567807','{20000000-0000-0000-0000-000000000007}');

INSERT INTO public.classes (id, name, grade_level, homeroom_teacher_id, academic_year_id) VALUES
 ('40000000-0000-0000-0000-000000000001','VII-A',7,'30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003'),
 ('40000000-0000-0000-0000-000000000002','VII-B',7,'30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003'),
 ('40000000-0000-0000-0000-000000000003','VIII-A',8,'30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003'),
 ('40000000-0000-0000-0000-000000000004','VIII-B',8,'30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000003'),
 ('40000000-0000-0000-0000-000000000005','IX-A',9,'30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000003');

INSERT INTO public.students (nis, nisn, full_name, gender, class_id, birth_date, parent_name, phone)
SELECT
  lpad((26001 + g)::text, 5, '0'),
  '00' || (12345600 + g)::text,
  (ARRAY['Andi','Rina','Fajar','Putri','Dimas','Ayu','Rizky','Nabila','Bagus','Intan','Yoga','Salsa','Arif','Melati','Galih','Citra','Hendra','Wulan','Ilham','Zahra'])[1 + (g % 20)]
   || ' ' ||
  (ARRAY['Pratama','Wijaya','Saputra','Rahmawati','Kurniawan','Permata','Hidayat','Anggraini','Setiawan','Maharani','Nugroho','Fitriani'])[1 + ((g * 7) % 12)],
  CASE WHEN g % 20 IN (1,3,5,7,9,11,13,15,17,19) THEN 'P' ELSE 'L' END,
  ('40000000-0000-0000-0000-00000000000' || (1 + (g % 5))::text)::uuid,
  DATE '2012-01-01' + ((g * 37) % 1000),
  'Bapak/Ibu ' || (ARRAY['Sutrisno','Suharti','Wahyudi','Sumarni','Joko','Sri Wahyuni','Agus','Lestari'])[1 + (g % 8)],
  '0812' || lpad((7000000 + g * 131)::text, 8, '0')
FROM generate_series(0, 59) g;

INSERT INTO public.attendance (student_id, date, status)
SELECT s.id, d::date,
  CASE WHEN (abs(hashtext(s.id::text || d::text)) % 100) < 88 THEN 'hadir'
       WHEN (abs(hashtext(s.id::text || d::text)) % 100) < 93 THEN 'sakit'
       WHEN (abs(hashtext(s.id::text || d::text)) % 100) < 97 THEN 'izin' ELSE 'alpa' END
FROM public.students s, generate_series(current_date - 13, current_date, interval '1 day') d
WHERE extract(isodow FROM d) < 7;