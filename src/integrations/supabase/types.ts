export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      accounts: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          parent_id: string | null;
          type: Database["public"]["Enums"]["account_type"];
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          parent_id?: string | null;
          type: Database["public"]["Enums"]["account_type"];
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          parent_id?: string | null;
          type?: Database["public"]["Enums"]["account_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "accounts_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "accounts_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      activities: {
        Row: {
          body: string | null;
          created_at: string;
          created_by: string;
          customer_id: string;
          id: string;
          kind: Database["public"]["Enums"]["activity_kind"];
          occurred_at: string;
          organization_id: string;
          title: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          created_by: string;
          customer_id: string;
          id?: string;
          kind?: Database["public"]["Enums"]["activity_kind"];
          occurred_at?: string;
          organization_id: string;
          title: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          created_by?: string;
          customer_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["activity_kind"];
          occurred_at?: string;
          organization_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activities_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activities_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance: {
        Row: {
          check_in: string | null;
          check_out: string | null;
          created_at: string;
          date: string;
          employee_id: string;
          hours: number | null;
          id: string;
          notes: string | null;
          organization_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          updated_at: string;
        };
        Insert: {
          check_in?: string | null;
          check_out?: string | null;
          created_at?: string;
          date: string;
          employee_id: string;
          hours?: number | null;
          id?: string;
          notes?: string | null;
          organization_id: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
        };
        Update: {
          check_in?: string | null;
          check_out?: string | null;
          created_at?: string;
          date?: string;
          employee_id?: string;
          hours?: number | null;
          id?: string;
          notes?: string | null;
          organization_id?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          name: string;
          organization_id: string;
          parent_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          organization_id: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          organization_id?: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          company: string | null;
          created_at: string;
          created_by: string;
          email: string | null;
          id: string;
          metadata: Json;
          name: string;
          notes: string | null;
          organization_id: string;
          phone: string | null;
          status: Database["public"]["Enums"]["customer_status"];
          tags: string[];
          updated_at: string;
        };
        Insert: {
          company?: string | null;
          created_at?: string;
          created_by: string;
          email?: string | null;
          id?: string;
          metadata?: Json;
          name: string;
          notes?: string | null;
          organization_id: string;
          phone?: string | null;
          status?: Database["public"]["Enums"]["customer_status"];
          tags?: string[];
          updated_at?: string;
        };
        Update: {
          company?: string | null;
          created_at?: string;
          created_by?: string;
          email?: string | null;
          id?: string;
          metadata?: Json;
          name?: string;
          notes?: string | null;
          organization_id?: string;
          phone?: string | null;
          status?: Database["public"]["Enums"]["customer_status"];
          tags?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customers_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      departments: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          manager_id: string | null;
          name: string;
          organization_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          manager_id?: string | null;
          name: string;
          organization_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          manager_id?: string | null;
          name?: string;
          organization_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "departments_manager_fk";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "departments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      employees: {
        Row: {
          address: string | null;
          avatar_url: string | null;
          birth_date: string | null;
          created_at: string;
          department_id: string | null;
          email: string | null;
          employee_code: string | null;
          first_name: string;
          hire_date: string | null;
          id: string;
          last_name: string;
          manager_id: string | null;
          notes: string | null;
          organization_id: string;
          phone: string | null;
          position_id: string | null;
          salary: number | null;
          status: Database["public"]["Enums"]["employee_status"];
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          created_at?: string;
          department_id?: string | null;
          email?: string | null;
          employee_code?: string | null;
          first_name: string;
          hire_date?: string | null;
          id?: string;
          last_name: string;
          manager_id?: string | null;
          notes?: string | null;
          organization_id: string;
          phone?: string | null;
          position_id?: string | null;
          salary?: number | null;
          status?: Database["public"]["Enums"]["employee_status"];
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          created_at?: string;
          department_id?: string | null;
          email?: string | null;
          employee_code?: string | null;
          first_name?: string;
          hire_date?: string | null;
          id?: string;
          last_name?: string;
          manager_id?: string | null;
          notes?: string | null;
          organization_id?: string;
          phone?: string | null;
          position_id?: string | null;
          salary?: number | null;
          status?: Database["public"]["Enums"]["employee_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employees_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employees_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employees_position_id_fkey";
            columns: ["position_id"];
            isOneToOne: false;
            referencedRelation: "positions";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_items: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          invoice_id: string;
          line_total: number;
          product_id: string | null;
          quantity: number;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          invoice_id: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          invoice_id?: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          amount_paid: number;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          due_date: string | null;
          id: string;
          invoice_number: string;
          issue_date: string;
          notes: string | null;
          order_id: string | null;
          organization_id: string;
          status: string;
          subtotal: number;
          tax: number;
          total: number;
          updated_at: string;
        };
        Insert: {
          amount_paid?: number;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          due_date?: string | null;
          id?: string;
          invoice_number: string;
          issue_date?: string;
          notes?: string | null;
          order_id?: string | null;
          organization_id: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Update: {
          amount_paid?: number;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          due_date?: string | null;
          id?: string;
          invoice_number?: string;
          issue_date?: string;
          notes?: string | null;
          order_id?: string | null;
          organization_id?: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      journal_entries: {
        Row: {
          created_at: string;
          created_by: string | null;
          entry_date: string;
          entry_no: string;
          id: string;
          memo: string | null;
          organization_id: string;
          posted_at: string | null;
          reference: string | null;
          status: Database["public"]["Enums"]["journal_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          entry_date?: string;
          entry_no: string;
          id?: string;
          memo?: string | null;
          organization_id: string;
          posted_at?: string | null;
          reference?: string | null;
          status?: Database["public"]["Enums"]["journal_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          entry_date?: string;
          entry_no?: string;
          id?: string;
          memo?: string | null;
          organization_id?: string;
          posted_at?: string | null;
          reference?: string | null;
          status?: Database["public"]["Enums"]["journal_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journal_entries_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      journal_lines: {
        Row: {
          account_id: string;
          created_at: string;
          credit: number;
          debit: number;
          description: string | null;
          entry_id: string;
          id: string;
          line_order: number;
        };
        Insert: {
          account_id: string;
          created_at?: string;
          credit?: number;
          debit?: number;
          description?: string | null;
          entry_id: string;
          id?: string;
          line_order?: number;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          credit?: number;
          debit?: number;
          description?: string | null;
          entry_id?: string;
          id?: string;
          line_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "journal_lines_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "journal_lines_entry_id_fkey";
            columns: ["entry_id"];
            isOneToOne: false;
            referencedRelation: "journal_entries";
            referencedColumns: ["id"];
          },
        ];
      };
      leave_requests: {
        Row: {
          approved_at: string | null;
          approver_id: string | null;
          created_at: string;
          days: number | null;
          employee_id: string;
          end_date: string;
          id: string;
          leave_type: Database["public"]["Enums"]["leave_type"];
          organization_id: string;
          reason: string | null;
          start_date: string;
          status: Database["public"]["Enums"]["leave_status"];
          updated_at: string;
        };
        Insert: {
          approved_at?: string | null;
          approver_id?: string | null;
          created_at?: string;
          days?: number | null;
          employee_id: string;
          end_date: string;
          id?: string;
          leave_type?: Database["public"]["Enums"]["leave_type"];
          organization_id: string;
          reason?: string | null;
          start_date: string;
          status?: Database["public"]["Enums"]["leave_status"];
          updated_at?: string;
        };
        Update: {
          approved_at?: string | null;
          approver_id?: string | null;
          created_at?: string;
          days?: number | null;
          employee_id?: string;
          end_date?: string;
          id?: string;
          leave_type?: Database["public"]["Enums"]["leave_type"];
          organization_id?: string;
          reason?: string | null;
          start_date?: string;
          status?: Database["public"]["Enums"]["leave_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leave_requests_approver_id_fkey";
            columns: ["approver_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leave_requests_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          line_total: number;
          order_id: string;
          product_id: string | null;
          quantity: number;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          line_total?: number;
          order_id: string;
          product_id?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          line_total?: number;
          order_id?: string;
          product_id?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          id: string;
          metadata: Json;
          notes: string | null;
          order_date: string;
          order_number: string;
          organization_id: string;
          status: string;
          subtotal: number;
          tax: number;
          total: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          metadata?: Json;
          notes?: string | null;
          order_date?: string;
          order_number: string;
          organization_id: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          metadata?: Json;
          notes?: string | null;
          order_date?: string;
          order_number?: string;
          organization_id?: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_members: {
        Row: {
          created_at: string;
          id: string;
          organization_id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          organization_id: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          organization_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          settings: Json;
          slug: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          owner_id: string;
          settings?: Json;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          settings?: Json;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          created_by: string | null;
          id: string;
          invoice_id: string;
          method: string;
          notes: string | null;
          organization_id: string;
          paid_at: string;
          reference: string | null;
        };
        Insert: {
          amount?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_id: string;
          method?: string;
          notes?: string | null;
          organization_id: string;
          paid_at?: string;
          reference?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_id?: string;
          method?: string;
          notes?: string | null;
          organization_id?: string;
          paid_at?: string;
          reference?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      payroll: {
        Row: {
          allowances: number;
          base_salary: number;
          created_at: string;
          deductions: number;
          employee_id: string;
          id: string;
          net_pay: number;
          notes: string | null;
          organization_id: string;
          paid_at: string | null;
          period_end: string;
          period_start: string;
          status: Database["public"]["Enums"]["payroll_status"];
          tax: number;
          updated_at: string;
        };
        Insert: {
          allowances?: number;
          base_salary?: number;
          created_at?: string;
          deductions?: number;
          employee_id: string;
          id?: string;
          net_pay?: number;
          notes?: string | null;
          organization_id: string;
          paid_at?: string | null;
          period_end: string;
          period_start: string;
          status?: Database["public"]["Enums"]["payroll_status"];
          tax?: number;
          updated_at?: string;
        };
        Update: {
          allowances?: number;
          base_salary?: number;
          created_at?: string;
          deductions?: number;
          employee_id?: string;
          id?: string;
          net_pay?: number;
          notes?: string | null;
          organization_id?: string;
          paid_at?: string | null;
          period_end?: string;
          period_start?: string;
          status?: Database["public"]["Enums"]["payroll_status"];
          tax?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payroll_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payroll_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      positions: {
        Row: {
          created_at: string;
          department_id: string | null;
          description: string | null;
          id: string;
          max_salary: number | null;
          min_salary: number | null;
          organization_id: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          department_id?: string | null;
          description?: string | null;
          id?: string;
          max_salary?: number | null;
          min_salary?: number | null;
          organization_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          department_id?: string | null;
          description?: string | null;
          id?: string;
          max_salary?: number | null;
          min_salary?: number | null;
          organization_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "positions_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "positions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          barcode: string | null;
          category_id: string | null;
          cost_price: number;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          low_stock_threshold: number;
          metadata: Json;
          name: string;
          organization_id: string;
          sale_price: number;
          sku: string;
          supplier_id: string | null;
          unit: string;
          updated_at: string;
        };
        Insert: {
          barcode?: string | null;
          category_id?: string | null;
          cost_price?: number;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          low_stock_threshold?: number;
          metadata?: Json;
          name: string;
          organization_id: string;
          sale_price?: number;
          sku: string;
          supplier_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Update: {
          barcode?: string | null;
          category_id?: string | null;
          cost_price?: number;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          low_stock_threshold?: number;
          metadata?: Json;
          name?: string;
          organization_id?: string;
          sale_price?: number;
          sku?: string;
          supplier_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      quotation_items: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          line_total: number;
          product_id: string | null;
          quantity: number;
          quotation_id: string;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          quotation_id: string;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          quotation_id?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quotation_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotation_items_quotation_id_fkey";
            columns: ["quotation_id"];
            isOneToOne: false;
            referencedRelation: "quotations";
            referencedColumns: ["id"];
          },
        ];
      };
      quotations: {
        Row: {
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          id: string;
          notes: string | null;
          organization_id: string;
          quote_date: string;
          quote_number: string;
          status: string;
          subtotal: number;
          tax: number;
          total: number;
          updated_at: string;
          valid_until: string | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          notes?: string | null;
          organization_id: string;
          quote_date?: string;
          quote_number: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          id?: string;
          notes?: string | null;
          organization_id?: string;
          quote_date?: string;
          quote_number?: string;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "quotations_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotations_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      stock: {
        Row: {
          created_at: string;
          id: string;
          organization_id: string;
          product_id: string;
          quantity: number;
          updated_at: string;
          warehouse_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          organization_id: string;
          product_id: string;
          quantity?: number;
          updated_at?: string;
          warehouse_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          organization_id?: string;
          product_id?: string;
          quantity?: number;
          updated_at?: string;
          warehouse_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      suppliers: {
        Row: {
          address: string | null;
          created_at: string;
          created_by: string | null;
          email: string | null;
          id: string;
          metadata: Json;
          name: string;
          notes: string | null;
          organization_id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          created_at?: string;
          created_by?: string | null;
          email?: string | null;
          id?: string;
          metadata?: Json;
          name: string;
          notes?: string | null;
          organization_id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          created_at?: string;
          created_by?: string | null;
          email?: string | null;
          id?: string;
          metadata?: Json;
          name?: string;
          notes?: string | null;
          organization_id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      warehouses: {
        Row: {
          address: string | null;
          code: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          is_default: boolean;
          name: string;
          organization_id: string;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          code?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_default?: boolean;
          name: string;
          organization_id: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          code?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_default?: boolean;
          name?: string;
          organization_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "warehouses_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_org_member: {
        Args: { _org_id: string; _user_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      account_type: "asset" | "liability" | "equity" | "revenue" | "expense";
      activity_kind: "note" | "call" | "email" | "meeting" | "task";
      app_role: "admin" | "manager" | "member";
      attendance_status: "present" | "absent" | "late" | "half_day" | "remote";
      customer_status: "lead" | "prospect" | "active" | "inactive" | "churned";
      employee_status: "active" | "on_leave" | "terminated" | "probation";
      journal_status: "draft" | "posted" | "void";
      leave_status: "pending" | "approved" | "rejected" | "cancelled";
      leave_type: "annual" | "sick" | "unpaid" | "maternity" | "paternity" | "other";
      payroll_status: "draft" | "processed" | "paid" | "cancelled";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      account_type: ["asset", "liability", "equity", "revenue", "expense"],
      activity_kind: ["note", "call", "email", "meeting", "task"],
      app_role: ["admin", "manager", "member"],
      attendance_status: ["present", "absent", "late", "half_day", "remote"],
      customer_status: ["lead", "prospect", "active", "inactive", "churned"],
      employee_status: ["active", "on_leave", "terminated", "probation"],
      journal_status: ["draft", "posted", "void"],
      leave_status: ["pending", "approved", "rejected", "cancelled"],
      leave_type: ["annual", "sick", "unpaid", "maternity", "paternity", "other"],
      payroll_status: ["draft", "processed", "paid", "cancelled"],
    },
  },
} as const;
