import type { ResumeData } from '../types';
import { uid } from '../utils/helpers';
import { v4 as uuidv4 } from "uuid";

export const defaultResume = (): ResumeData => ({
  id: uuidv4(),
  fullName: "Your Name",
  title: "Full Stack Developer",
  email: "you@example.com",
  phone: "+1 555 555 5555",
  location: "Your City, Country",
  summary:
    "A concise professional summary that highlights experience, strengths and what kind of roles you are targeting.",
  education: [
    {
      id: uid("edu_"),
      school: "University Name",
      degree: "B.Sc. in Computer Science",
      start: "2016",
      end: "2020",
      details: "Relevant coursework: Algorithms, Systems, Databases",
    },
  ],
  experience: [
    {
      id: uid("exp_"),
      company: "Company Inc.",
      position: "Software Engineer",
      start: "2021",
      end: "Present",
      details:
        "Worked on backend services, microservices architecture, and CI/CD automation.",
    },
  ],
  skills: ["JavaScript", "TypeScript", "React", "Node.js"],
});