declare module '@mono.co/connect.js' {
  type Options = {
    key: string;
    scope: 'auth';
    data: { customer: { name: string; email: string } };
    reference?: string;
    onSuccess: (result: { code: string }) => void;
    onClose?: () => void;
    onEvent?: (name: string, data?: { errorMessage?: string }) => void;
  };
  export default class Connect {
    constructor(options: Options);
    setup(config?: { selectedInstitution: { id: string; auth_method: string } }): void;
    open(): void;
    close(): void;
  }
}
