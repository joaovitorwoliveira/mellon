export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  debugPayload?: string;
};

export type MailConfig = {
  apiKey: string;
  fromEmail: string;
  fromName: string;
};
