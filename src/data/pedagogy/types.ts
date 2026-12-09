import { TopicId } from '../../types';

export interface PedagogyConceptSeed {
  code: string;
  topic: TopicId;
  term: string;
  reference: string;
  coreDefinition: string;
  practicalPurpose: string;
  schoolCase: string;
  correctCaseAction: string;
  commonTrap: string;
  criticalSynthesis: string;
  explanation: string;
}
