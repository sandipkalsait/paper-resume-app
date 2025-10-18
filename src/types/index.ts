export type Education = {
  id: string;
  school: string;
  degree: string;
  start: string;
  end: string;
  details?: string;
};

export type Experience = {
  id: string;
  company: string;
  position: string;
  start: string;
  end: string;
  details?: string;
};

export interface ResumeData {
  id: string;
  fullName: string;
  title: string;
  location: string;
  email: string;
  phone: string;
  summary: string;
  education: Education[];
  experience: Experience[];
  skills: string[];
}