export {};

interface RequestArguments {
  readonly method: string;
  readonly params?: readonly unknown[] | object;
}

interface Eip1193Provider {
  isMetaMask?: boolean;
  isConnected?: () => boolean;
  request: <T = unknown>(args: RequestArguments) => Promise<T>;
  on: (eventName: string, listener: (...args: any[]) => void) => void;
  removeListener: (eventName: string, listener: (...args: any[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}