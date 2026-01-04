export type Department = 'Tech' | 'Sales' | 'Marketing' | 'Product' | 'Design';
export type JobStatus = 'Ouvert' | 'Fermé' | 'En pause';
export type Location = 'Tunis' | 'Remote' | 'Sousse' | 'Sfax';
export type Source = 'LinkedIn' | 'Cooptation' | 'Spontanée' | 'Job Board' | 'Indeed' | 'Welcome to the Jungle';
export type PipelineStage = 'a_trier' | 'entretien_rh' | 'test_technique' | 'entretien_manager' | 'offre_faite' | 'recrute';

export interface Job {
  id: string;
  title: string;
  department: Department;
  status: JobStatus;
  location: Location;
  createdAt: string;
  candidateCount: number;
}

export interface Scorecard {
  techSkills: number;
  cultureFit: number;
  motivation: number;
  average: number;
  comment?: string;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  linkedIn?: string;
  cvUrl?: string;
  source: Source;
  stage: PipelineStage;
  jobId: string;
  scorecard?: Scorecard;
  matchingScore: number; // AI-generated matching score (0-100)
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  candidateId: string;
  action: string;
  user: string;
  timestamp: string;
}

export const pipelineStages: { id: PipelineStage; label: string; color: string }[] = [
  { id: 'a_trier', label: 'À trier', color: 'bg-stage-new' },
  { id: 'entretien_rh', label: 'Entretien RH', color: 'bg-stage-hr' },
  { id: 'test_technique', label: 'Test Technique', color: 'bg-stage-tech' },
  { id: 'entretien_manager', label: 'Entretien Manager', color: 'bg-stage-manager' },
  { id: 'offre_faite', label: 'Offre faite', color: 'bg-stage-offer' },
  { id: 'recrute', label: 'Recruté', color: 'bg-stage-hired' },
];

export const mockJobs: Job[] = [
  {
    id: '1',
    title: 'Développeur Fullstack Senior',
    department: 'Tech',
    status: 'Ouvert',
    location: 'Tunis',
    createdAt: '2024-01-15',
    candidateCount: 12,
  },
  {
    id: '2',
    title: 'Product Designer',
    department: 'Design',
    status: 'Ouvert',
    location: 'Remote',
    createdAt: '2024-01-20',
    candidateCount: 8,
  },
  {
    id: '3',
    title: 'Sales Manager',
    department: 'Sales',
    status: 'Ouvert',
    location: 'Sousse',
    createdAt: '2024-01-22',
    candidateCount: 5,
  },
  {
    id: '4',
    title: 'Growth Marketing Lead',
    department: 'Marketing',
    status: 'En pause',
    location: 'Tunis',
    createdAt: '2024-01-10',
    candidateCount: 3,
  },
  {
    id: '5',
    title: 'DevOps Engineer',
    department: 'Tech',
    status: 'Ouvert',
    location: 'Remote',
    createdAt: '2024-01-25',
    candidateCount: 6,
  },
];

export const mockCandidates: Candidate[] = [
  {
    id: '1',
    firstName: 'Sami',
    lastName: 'Ben Ali',
    email: 'sami.benali@email.com',
    phone: '+216 98 123 456',
    linkedIn: 'https://linkedin.com/in/samibenali',
    source: 'LinkedIn',
    stage: 'entretien_manager',
    jobId: '1',
    scorecard: { techSkills: 5, cultureFit: 4, motivation: 5, average: 4.67 },
    matchingScore: 92,
    createdAt: '2024-01-16',
    updatedAt: '2024-01-28',
  },
  {
    id: '2',
    firstName: 'Amira',
    lastName: 'Khelifi',
    email: 'amira.khelifi@email.com',
    phone: '+216 55 789 012',
    linkedIn: 'https://linkedin.com/in/amirakhelifi',
    source: 'Cooptation',
    stage: 'test_technique',
    jobId: '1',
    scorecard: { techSkills: 4, cultureFit: 5, motivation: 4, average: 4.33 },
    matchingScore: 87,
    createdAt: '2024-01-17',
    updatedAt: '2024-01-26',
  },
  {
    id: '3',
    firstName: 'Youssef',
    lastName: 'Trabelsi',
    email: 'youssef.t@email.com',
    phone: '+216 22 345 678',
    source: 'Job Board',
    stage: 'a_trier',
    jobId: '1',
    matchingScore: 45,
    createdAt: '2024-01-28',
    updatedAt: '2024-01-28',
  },
  {
    id: '4',
    firstName: 'Leila',
    lastName: 'Mhamdi',
    email: 'leila.mhamdi@email.com',
    phone: '+216 99 567 890',
    linkedIn: 'https://linkedin.com/in/leilamhamdi',
    source: 'LinkedIn',
    stage: 'entretien_rh',
    jobId: '1',
    matchingScore: 78,
    createdAt: '2024-01-20',
    updatedAt: '2024-01-25',
  },
  {
    id: '5',
    firstName: 'Mohamed',
    lastName: 'Gharbi',
    email: 'mohamed.gharbi@email.com',
    phone: '+216 50 111 222',
    source: 'Indeed',
    stage: 'offre_faite',
    jobId: '1',
    scorecard: { techSkills: 5, cultureFit: 5, motivation: 5, average: 5 },
    matchingScore: 95,
    createdAt: '2024-01-12',
    updatedAt: '2024-01-29',
  },
  {
    id: '6',
    firstName: 'Nour',
    lastName: 'Sassi',
    email: 'nour.sassi@email.com',
    phone: '+216 23 444 555',
    source: 'Spontanée',
    stage: 'a_trier',
    jobId: '1',
    matchingScore: 62,
    createdAt: '2024-01-29',
    updatedAt: '2024-01-29',
  },
  {
    id: '7',
    firstName: 'Karim',
    lastName: 'Bouazizi',
    email: 'karim.b@email.com',
    phone: '+216 91 666 777',
    linkedIn: 'https://linkedin.com/in/karimbouazizi',
    source: 'LinkedIn',
    stage: 'recrute',
    jobId: '1',
    scorecard: { techSkills: 5, cultureFit: 4, motivation: 5, average: 4.67 },
    matchingScore: 89,
    createdAt: '2024-01-05',
    updatedAt: '2024-01-30',
  },
  {
    id: '8',
    firstName: 'Ines',
    lastName: 'Hamdi',
    email: 'ines.hamdi@email.com',
    phone: '+216 52 888 999',
    source: 'Welcome to the Jungle',
    stage: 'a_trier',
    jobId: '2',
    matchingScore: 71,
    createdAt: '2024-01-25',
    updatedAt: '2024-01-25',
  },
  {
    id: '9',
    firstName: 'Riadh',
    lastName: 'Mejri',
    email: 'riadh.mejri@email.com',
    phone: '+216 25 000 111',
    source: 'Cooptation',
    stage: 'entretien_rh',
    jobId: '2',
    matchingScore: 83,
    createdAt: '2024-01-22',
    updatedAt: '2024-01-27',
  },
  {
    id: '10',
    firstName: 'Hana',
    lastName: 'Ferchichi',
    email: 'hana.f@email.com',
    phone: '+216 28 333 444',
    source: 'LinkedIn',
    stage: 'a_trier',
    jobId: '1',
    matchingScore: 38,
    createdAt: '2024-01-30',
    updatedAt: '2024-01-30',
  },
  {
    id: '11',
    firstName: 'Anis',
    lastName: 'Jebali',
    email: 'anis.jebali@email.com',
    phone: '+216 54 777 888',
    linkedIn: 'https://linkedin.com/in/anisjebali',
    source: 'Job Board',
    stage: 'test_technique',
    jobId: '1',
    matchingScore: 81,
    createdAt: '2024-01-18',
    updatedAt: '2024-01-27',
  },
  {
    id: '12',
    firstName: 'Fatma',
    lastName: 'Bouzid',
    email: 'fatma.b@email.com',
    phone: '+216 97 222 333',
    source: 'Spontanée',
    stage: 'a_trier',
    jobId: '1',
    matchingScore: 55,
    createdAt: '2024-01-29',
    updatedAt: '2024-01-29',
  },
];

export const mockActivities: Activity[] = [
  {
    id: '1',
    candidateId: '1',
    action: 'Déplacé vers Entretien Manager',
    user: 'Marie Dupont',
    timestamp: '2024-01-28T14:30:00',
  },
  {
    id: '2',
    candidateId: '1',
    action: 'Scorecard mise à jour',
    user: 'Jean Martin',
    timestamp: '2024-01-27T10:15:00',
  },
  {
    id: '3',
    candidateId: '5',
    action: 'Offre envoyée',
    user: 'Marie Dupont',
    timestamp: '2024-01-29T09:00:00',
  },
];
