import { createClient } from '@supabase/supabase-js';
// FIX: Import TransactionType to be used in explicit type definitions.
import { Transaction, TransactionType } from '../types';

const supabaseUrl = 'https://ceigzxxcxbjtaszjdxol.supabase.co';
const supabaseAnonKey = 'sb_publishable_5Wbr9D3NgGWOEQbLT-qgZg_63NztfkS';

interface Database {
  public: {
    Tables: {
      transactions: {
        Row: Transaction;
      };
    };
  };
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);