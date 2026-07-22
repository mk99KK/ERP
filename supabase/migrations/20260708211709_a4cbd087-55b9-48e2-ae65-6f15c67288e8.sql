
-- Enums
CREATE TYPE public.employee_status AS ENUM ('active','on_leave','terminated','probation');
CREATE TYPE public.attendance_status AS ENUM ('present','absent','late','half_day','remote');
CREATE TYPE public.leave_type AS ENUM ('annual','sick','unpaid','maternity','paternity','other');
CREATE TYPE public.leave_status AS ENUM ('pending','approved','rejected','cancelled');
CREATE TYPE public.payroll_status AS ENUM ('draft','processed','paid','cancelled');

-- Departments
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  manager_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view departments" ON public.departments FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert departments" ON public.departments FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update departments" ON public.departments FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete departments" ON public.departments FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_departments_updated BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Positions
CREATE TABLE public.positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  min_salary numeric(14,2),
  max_salary numeric(14,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.positions TO authenticated;
GRANT ALL ON public.positions TO service_role;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view positions" ON public.positions FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert positions" ON public.positions FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update positions" ON public.positions FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete positions" ON public.positions FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_positions_updated BEFORE UPDATE ON public.positions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Employees
CREATE TABLE public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_code text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text,
  phone text,
  avatar_url text,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  position_id uuid REFERENCES public.positions(id) ON DELETE SET NULL,
  manager_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  hire_date date,
  birth_date date,
  address text,
  salary numeric(14,2),
  status public.employee_status NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employees TO authenticated;
GRANT ALL ON public.employees TO service_role;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view employees" ON public.employees FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert employees" ON public.employees FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update employees" ON public.employees FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete employees" ON public.employees FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.departments ADD CONSTRAINT departments_manager_fk FOREIGN KEY (manager_id) REFERENCES public.employees(id) ON DELETE SET NULL;

-- Attendance
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date date NOT NULL,
  check_in timestamptz,
  check_out timestamptz,
  hours numeric(6,2),
  status public.attendance_status NOT NULL DEFAULT 'present',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view attendance" ON public.attendance FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert attendance" ON public.attendance FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update attendance" ON public.attendance FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete attendance" ON public.attendance FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_attendance_updated BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Leave requests
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type public.leave_type NOT NULL DEFAULT 'annual',
  start_date date NOT NULL,
  end_date date NOT NULL,
  days numeric(5,2),
  reason text,
  status public.leave_status NOT NULL DEFAULT 'pending',
  approver_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_requests TO authenticated;
GRANT ALL ON public.leave_requests TO service_role;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view leave" ON public.leave_requests FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert leave" ON public.leave_requests FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update leave" ON public.leave_requests FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete leave" ON public.leave_requests FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_leave_updated BEFORE UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.calc_leave_days()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.days IS NULL AND NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL THEN
    NEW.days := (NEW.end_date - NEW.start_date) + 1;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_leave_days BEFORE INSERT OR UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.calc_leave_days();

-- Payroll
CREATE TABLE public.payroll (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  base_salary numeric(14,2) NOT NULL DEFAULT 0,
  allowances numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  tax numeric(14,2) NOT NULL DEFAULT 0,
  net_pay numeric(14,2) NOT NULL DEFAULT 0,
  status public.payroll_status NOT NULL DEFAULT 'draft',
  paid_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payroll TO authenticated;
GRANT ALL ON public.payroll TO service_role;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org members view payroll" ON public.payroll FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members insert payroll" ON public.payroll FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members update payroll" ON public.payroll FOR UPDATE USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "org members delete payroll" ON public.payroll FOR DELETE USING (public.is_org_member(auth.uid(), organization_id));
CREATE TRIGGER trg_payroll_updated BEFORE UPDATE ON public.payroll FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_employees_org ON public.employees(organization_id);
CREATE INDEX idx_attendance_emp_date ON public.attendance(employee_id, date DESC);
CREATE INDEX idx_leave_emp ON public.leave_requests(employee_id);
CREATE INDEX idx_payroll_emp ON public.payroll(employee_id);
