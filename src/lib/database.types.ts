
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "foto_lansia": {
                  Row: {
                    "created_at": string,"id": string,"kunjungan_id": string | null,"lansia_id": string,"path": string,"tanggal_foto": string,"thumb_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kunjungan_id"?: string | null,"lansia_id": string,"path": string,"tanggal_foto": string,"thumb_path"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kunjungan_id"?: string | null,"lansia_id"?: string,"path"?: string,"tanggal_foto"?: string,"thumb_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "foto_lansia_kunjungan_id_fkey"
      columns: ["kunjungan_id"]
isOneToOne: false
      referencedRelation: "kunjungan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "foto_lansia_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "lansia"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "foto_lansia_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lama_kunjungan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "foto_lansia_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lansia"
      referencedColumns: ["id"]
    }
                  ]
                },"kontak_darurat": {
                  Row: {
                    "hubungan": string,"id": string,"lansia_id": string,"nama": string,"no_hp": string,"terverifikasi": boolean,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                    "hubungan": string,"id"?: string,"lansia_id": string,"nama": string,"no_hp": string,"terverifikasi"?: boolean,"urutan": number
                  }
                  Update: {
                    "hubungan"?: string,"id"?: string,"lansia_id"?: string,"nama"?: string,"no_hp"?: string,"terverifikasi"?: boolean,"urutan"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "kontak_darurat_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "lansia"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontak_darurat_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lama_kunjungan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kontak_darurat_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lansia"
      referencedColumns: ["id"]
    }
                  ]
                },"kunjungan": {
                  Row: {
                    "ada_foto": boolean,"catatan_laporan": string | null,"catatan_relawan": string | null,"created_at": string,"dilaporkan_pada": string | null,"gula_darah": string | null,"id": string,"jam": string,"jenis": string,"kebutuhan_baru": (string)[],"kegiatan_dilakukan": (string)[],"kehadiran": string | null,"kondisi": string | null,"lansia_id": string,"pengingat": (string)[],"rekomendasi_prioritas": string | null,"relawan_1_id": string,"relawan_2_id": string | null,"rencana_kegiatan": (string)[],"status": string,"tanggal": string,"tekanan_darah": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ada_foto"?: boolean,"catatan_laporan"?: string | null,"catatan_relawan"?: string | null,"created_at"?: string,"dilaporkan_pada"?: string | null,"gula_darah"?: string | null,"id"?: string,"jam": string,"jenis": string,"kebutuhan_baru"?: (string)[],"kegiatan_dilakukan"?: (string)[],"kehadiran"?: string | null,"kondisi"?: string | null,"lansia_id": string,"pengingat"?: (string)[],"rekomendasi_prioritas"?: string | null,"relawan_1_id": string,"relawan_2_id"?: string | null,"rencana_kegiatan"?: (string)[],"status"?: string,"tanggal": string,"tekanan_darah"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "ada_foto"?: boolean,"catatan_laporan"?: string | null,"catatan_relawan"?: string | null,"created_at"?: string,"dilaporkan_pada"?: string | null,"gula_darah"?: string | null,"id"?: string,"jam"?: string,"jenis"?: string,"kebutuhan_baru"?: (string)[],"kegiatan_dilakukan"?: (string)[],"kehadiran"?: string | null,"kondisi"?: string | null,"lansia_id"?: string,"pengingat"?: (string)[],"rekomendasi_prioritas"?: string | null,"relawan_1_id"?: string,"relawan_2_id"?: string | null,"rencana_kegiatan"?: (string)[],"status"?: string,"tanggal"?: string,"tekanan_darah"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kunjungan_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "lansia"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kunjungan_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lama_kunjungan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kunjungan_lansia_id_fkey"
      columns: ["lansia_id"]
isOneToOne: false
      referencedRelation: "v_lansia"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kunjungan_relawan_1_id_fkey"
      columns: ["relawan_1_id"]
isOneToOne: false
      referencedRelation: "relawan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kunjungan_relawan_2_id_fkey"
      columns: ["relawan_2_id"]
isOneToOne: false
      referencedRelation: "relawan"
      referencedColumns: ["id"]
    }
                  ]
                },"lansia": {
                  Row: {
                    "agama": string | null,"alamat": string | null,"alasan_prioritas": string | null,"alat_bantu": (string)[],"butuh_kesehatan": boolean,"butuh_pangan": boolean,"butuh_pendampingan": boolean,"butuh_rumah": boolean,"butuh_sosial": boolean,"butuh_transportasi": boolean,"catatan_terbatas": string | null,"created_at": string,"faskes_rujukan": string | null,"foto_path": string | null,"foto_thumb_path": string | null,"id": string,"jenis_kelamin": string | null,"ket_kesehatan": string | null,"ket_pangan": string | null,"ket_pendampingan": string | null,"ket_rumah": string | null,"ket_sosial": string | null,"ket_transportasi": string | null,"kode": string,"kondisi_ekonomi": string | null,"mobilitas": string | null,"nama_lengkap": string,"nama_panggilan": string | null,"nik": string | null,"patokan_rumah": string | null,"pemberi_persetujuan": string | null,"penanggung_biaya": string | null,"penyakit_kondisi": string | null,"pic_relawan_id": string | null,"prioritas": string | null,"rentang_pendapatan": string | null,"risiko_jatuh": string | null,"rt": string | null,"rw": string,"setuju_didata": boolean,"setuju_difoto": boolean,"setuju_kontak": boolean,"status": string,"status_bansos": string | null,"status_jaminan": string | null,"status_tinggal": string | null,"sumber_pendapatan_tambahan": string | null,"sumber_pendapatan_utama": string | null,"tanggal_foto": string | null,"tanggal_kunjungan_terakhir": string | null,"tanggal_lahir": string | null,"tanggal_pendataan": string,"tinggal_bersama": string | null,"tingkat_kondisi": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agama"?: string | null,"alamat"?: string | null,"alasan_prioritas"?: string | null,"alat_bantu"?: (string)[],"butuh_kesehatan"?: boolean,"butuh_pangan"?: boolean,"butuh_pendampingan"?: boolean,"butuh_rumah"?: boolean,"butuh_sosial"?: boolean,"butuh_transportasi"?: boolean,"catatan_terbatas"?: string | null,"created_at"?: string,"faskes_rujukan"?: string | null,"foto_path"?: string | null,"foto_thumb_path"?: string | null,"id"?: string,"jenis_kelamin"?: string | null,"ket_kesehatan"?: string | null,"ket_pangan"?: string | null,"ket_pendampingan"?: string | null,"ket_rumah"?: string | null,"ket_sosial"?: string | null,"ket_transportasi"?: string | null,"kode"?: string,"kondisi_ekonomi"?: string | null,"mobilitas"?: string | null,"nama_lengkap": string,"nama_panggilan"?: string | null,"nik"?: string | null,"patokan_rumah"?: string | null,"pemberi_persetujuan"?: string | null,"penanggung_biaya"?: string | null,"penyakit_kondisi"?: string | null,"pic_relawan_id"?: string | null,"prioritas"?: string | null,"rentang_pendapatan"?: string | null,"risiko_jatuh"?: string | null,"rt"?: string | null,"rw"?: string,"setuju_didata"?: boolean,"setuju_difoto"?: boolean,"setuju_kontak"?: boolean,"status"?: string,"status_bansos"?: string | null,"status_jaminan"?: string | null,"status_tinggal"?: string | null,"sumber_pendapatan_tambahan"?: string | null,"sumber_pendapatan_utama"?: string | null,"tanggal_foto"?: string | null,"tanggal_kunjungan_terakhir"?: string | null,"tanggal_lahir"?: string | null,"tanggal_pendataan"?: string,"tinggal_bersama"?: string | null,"tingkat_kondisi"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "agama"?: string | null,"alamat"?: string | null,"alasan_prioritas"?: string | null,"alat_bantu"?: (string)[],"butuh_kesehatan"?: boolean,"butuh_pangan"?: boolean,"butuh_pendampingan"?: boolean,"butuh_rumah"?: boolean,"butuh_sosial"?: boolean,"butuh_transportasi"?: boolean,"catatan_terbatas"?: string | null,"created_at"?: string,"faskes_rujukan"?: string | null,"foto_path"?: string | null,"foto_thumb_path"?: string | null,"id"?: string,"jenis_kelamin"?: string | null,"ket_kesehatan"?: string | null,"ket_pangan"?: string | null,"ket_pendampingan"?: string | null,"ket_rumah"?: string | null,"ket_sosial"?: string | null,"ket_transportasi"?: string | null,"kode"?: string,"kondisi_ekonomi"?: string | null,"mobilitas"?: string | null,"nama_lengkap"?: string,"nama_panggilan"?: string | null,"nik"?: string | null,"patokan_rumah"?: string | null,"pemberi_persetujuan"?: string | null,"penanggung_biaya"?: string | null,"penyakit_kondisi"?: string | null,"pic_relawan_id"?: string | null,"prioritas"?: string | null,"rentang_pendapatan"?: string | null,"risiko_jatuh"?: string | null,"rt"?: string | null,"rw"?: string,"setuju_didata"?: boolean,"setuju_difoto"?: boolean,"setuju_kontak"?: boolean,"status"?: string,"status_bansos"?: string | null,"status_jaminan"?: string | null,"status_tinggal"?: string | null,"sumber_pendapatan_tambahan"?: string | null,"sumber_pendapatan_utama"?: string | null,"tanggal_foto"?: string | null,"tanggal_kunjungan_terakhir"?: string | null,"tanggal_lahir"?: string | null,"tanggal_pendataan"?: string,"tinggal_bersama"?: string | null,"tingkat_kondisi"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lansia_pic_relawan_id_fkey"
      columns: ["pic_relawan_id"]
isOneToOne: false
      referencedRelation: "relawan"
      referencedColumns: ["id"]
    }
                  ]
                },"relawan": {
                  Row: {
                    "aktif": boolean,"created_at": string,"id": string,"nama": string,"no_hp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"created_at"?: string,"id"?: string,"nama": string,"no_hp"?: string | null
                  }
                  Update: {
                    "aktif"?: boolean,"created_at"?: string,"id"?: string,"nama"?: string,"no_hp"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "v_demografi_lansia": {
                  Row: {
                    "dimensi": string | null,"jumlah": number | null,"kategori": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_kebutuhan": {
                  Row: {
                    "jumlah": number | null,"kebutuhan": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_kebutuhan_rt": {
                  Row: {
                    "jumlah": number | null,"kebutuhan": string | null,"rt": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_lama_kunjungan": {
                  Row: {
                    "foto_path": string | null,"foto_thumb_path": string | null,"hari": number | null,"id": string,"nama_lengkap": string,"prioritas": string | null,"rt": string | null,"setuju_difoto": boolean
                  }
                  ComputedFields: never
                  Insert: {
                           "foto_path"?: string | null,"foto_thumb_path"?: string | null,"hari"?: never,"id"?: string | null,"nama_lengkap"?: string | null,"prioritas"?: string | null,"rt"?: string | null,"setuju_difoto"?: boolean | null
                         }
                        Update: {
                           "foto_path"?: string | null,"foto_thumb_path"?: string | null,"hari"?: never,"id"?: string | null,"nama_lengkap"?: string | null,"prioritas"?: string | null,"rt"?: string | null,"setuju_difoto"?: boolean | null
                         }
                        Relationships: [
                    
                  ]
                },"v_lansia": {
                  Row: {
                    "agama": string | null,"alamat": string | null,"alasan_prioritas": string | null,"alat_bantu": (string)[],"butuh_kesehatan": boolean,"butuh_pangan": boolean,"butuh_pendampingan": boolean,"butuh_rumah": boolean,"butuh_sosial": boolean,"butuh_transportasi": boolean,"catatan_terbatas": string | null,"created_at": string,"data_lengkap": boolean | null,"faskes_rujukan": string | null,"foto_path": string | null,"foto_thumb_path": string | null,"id": string,"jenis_kelamin": string | null,"ket_kesehatan": string | null,"ket_pangan": string | null,"ket_pendampingan": string | null,"ket_rumah": string | null,"ket_sosial": string | null,"ket_transportasi": string | null,"kode": string,"kondisi_ekonomi": string | null,"mobilitas": string | null,"nama_lengkap": string,"nama_panggilan": string | null,"nik": string | null,"patokan_rumah": string | null,"pemberi_persetujuan": string | null,"penanggung_biaya": string | null,"penyakit_kondisi": string | null,"pic_relawan_id": string | null,"prioritas": string | null,"rentang_pendapatan": string | null,"risiko_jatuh": string | null,"rt": string | null,"rw": string,"setuju_didata": boolean,"setuju_difoto": boolean,"setuju_kontak": boolean,"status": string,"status_bansos": string | null,"status_jaminan": string | null,"status_tinggal": string | null,"sumber_pendapatan_tambahan": string | null,"sumber_pendapatan_utama": string | null,"tanggal_foto": string | null,"tanggal_kunjungan_terakhir": string | null,"tanggal_lahir": string | null,"tanggal_pendataan": string,"tinggal_bersama": string | null,"tingkat_kondisi": string | null,"updated_at": string,"usia": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "agama"?: string | null,"alamat"?: string | null,"alasan_prioritas"?: string | null,"alat_bantu"?: (string)[] | null,"butuh_kesehatan"?: boolean | null,"butuh_pangan"?: boolean | null,"butuh_pendampingan"?: boolean | null,"butuh_rumah"?: boolean | null,"butuh_sosial"?: boolean | null,"butuh_transportasi"?: boolean | null,"catatan_terbatas"?: string | null,"created_at"?: string | null,"data_lengkap"?: never,"faskes_rujukan"?: string | null,"foto_path"?: string | null,"foto_thumb_path"?: string | null,"id"?: string | null,"jenis_kelamin"?: string | null,"ket_kesehatan"?: string | null,"ket_pangan"?: string | null,"ket_pendampingan"?: string | null,"ket_rumah"?: string | null,"ket_sosial"?: string | null,"ket_transportasi"?: string | null,"kode"?: string | null,"kondisi_ekonomi"?: string | null,"mobilitas"?: string | null,"nama_lengkap"?: string | null,"nama_panggilan"?: string | null,"nik"?: string | null,"patokan_rumah"?: string | null,"pemberi_persetujuan"?: string | null,"penanggung_biaya"?: string | null,"penyakit_kondisi"?: string | null,"pic_relawan_id"?: string | null,"prioritas"?: string | null,"rentang_pendapatan"?: string | null,"risiko_jatuh"?: string | null,"rt"?: string | null,"rw"?: string | null,"setuju_didata"?: boolean | null,"setuju_difoto"?: boolean | null,"setuju_kontak"?: boolean | null,"status"?: string | null,"status_bansos"?: string | null,"status_jaminan"?: string | null,"status_tinggal"?: string | null,"sumber_pendapatan_tambahan"?: string | null,"sumber_pendapatan_utama"?: string | null,"tanggal_foto"?: string | null,"tanggal_kunjungan_terakhir"?: string | null,"tanggal_lahir"?: string | null,"tanggal_pendataan"?: string | null,"tinggal_bersama"?: string | null,"tingkat_kondisi"?: string | null,"updated_at"?: string | null,"usia"?: never
                         }
                        Update: {
                           "agama"?: string | null,"alamat"?: string | null,"alasan_prioritas"?: string | null,"alat_bantu"?: (string)[] | null,"butuh_kesehatan"?: boolean | null,"butuh_pangan"?: boolean | null,"butuh_pendampingan"?: boolean | null,"butuh_rumah"?: boolean | null,"butuh_sosial"?: boolean | null,"butuh_transportasi"?: boolean | null,"catatan_terbatas"?: string | null,"created_at"?: string | null,"data_lengkap"?: never,"faskes_rujukan"?: string | null,"foto_path"?: string | null,"foto_thumb_path"?: string | null,"id"?: string | null,"jenis_kelamin"?: string | null,"ket_kesehatan"?: string | null,"ket_pangan"?: string | null,"ket_pendampingan"?: string | null,"ket_rumah"?: string | null,"ket_sosial"?: string | null,"ket_transportasi"?: string | null,"kode"?: string | null,"kondisi_ekonomi"?: string | null,"mobilitas"?: string | null,"nama_lengkap"?: string | null,"nama_panggilan"?: string | null,"nik"?: string | null,"patokan_rumah"?: string | null,"pemberi_persetujuan"?: string | null,"penanggung_biaya"?: string | null,"penyakit_kondisi"?: string | null,"pic_relawan_id"?: string | null,"prioritas"?: string | null,"rentang_pendapatan"?: string | null,"risiko_jatuh"?: string | null,"rt"?: string | null,"rw"?: string | null,"setuju_didata"?: boolean | null,"setuju_difoto"?: boolean | null,"setuju_kontak"?: boolean | null,"status"?: string | null,"status_bansos"?: string | null,"status_jaminan"?: string | null,"status_tinggal"?: string | null,"sumber_pendapatan_tambahan"?: string | null,"sumber_pendapatan_utama"?: string | null,"tanggal_foto"?: string | null,"tanggal_kunjungan_terakhir"?: string | null,"tanggal_lahir"?: string | null,"tanggal_pendataan"?: string | null,"tinggal_bersama"?: string | null,"tingkat_kondisi"?: string | null,"updated_at"?: string | null,"usia"?: never
                         }
                        Relationships: [
                    {
      foreignKeyName: "lansia_pic_relawan_id_fkey"
      columns: ["pic_relawan_id"]
isOneToOne: false
      referencedRelation: "relawan"
      referencedColumns: ["id"]
    }
                  ]
                },"v_ringkasan_lansia": {
                  Row: {
                    "p1": number | null,"p2": number | null,"tinggal_sendiri": number | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_sebaran_rt": {
                  Row: {
                    "jumlah": number | null,"prioritas": string | null,"rt": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_usia_rt": {
                  Row: {
                    "jumlah": number | null,"kategori": string | null,"rt": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "ganti_foto_profil":
{ Args: { "p_lansia_id": string,"p_path": string,"p_tanggal": string,"p_thumb_path": string }; Returns: {
              "path": string,"thumb_path": string
            }[]
                           },
"hapus_foto_lansia":
{ Args: { "p_foto_id": string }; Returns: {
              "path": string,"thumb_path": string
            }[]
                           },
"hapus_foto_profil":
{ Args: { "p_lansia_id": string }; Returns: {
              "path": string,"thumb_path": string
            }[]
                           },
"kirim_laporan":
{ Args: { "p_id": string,"p_kirim": boolean,"p_laporan": Json,"p_today": string }; Returns: {
              "id": string,"lansia_id": string,"tanggal": string
            }[]
                           },
"next_lansia_kode":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"simpan_lansia":
{ Args: { "p_id": string,"p_kontak": Json,"p_lansia": Json }; Returns: {
              "id": string,"kode": string
            }[]
                           },
"tambah_foto_lansia":
{ Args: { "p_kunjungan_id": string,"p_lansia_id": string,"p_path": string,"p_tanggal": string,"p_thumb_path": string }; Returns: {
              "path": string,"thumb_path": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
