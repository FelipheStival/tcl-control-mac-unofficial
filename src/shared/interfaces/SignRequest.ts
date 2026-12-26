import type { AwsCredentials } from './AwsCredentials';

export interface SignRequest {
    method: string;
    host: string;
    path: string;
    query: string;
    body: string;
    region: string;
    service: string;
    credentials: AwsCredentials;
    amzDate: string;
}
