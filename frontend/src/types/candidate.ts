export type CandidateListItem = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  education: string | null;
  workExperience: string | null;
  hasCv: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CandidateListResponse = {
  items: CandidateListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
