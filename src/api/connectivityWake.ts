// Native network connectivity is enough for a LAN backend: public internet
// validation is deliberately not required. Unknown states are not treated as online.
export class ConnectivityWake {
  private connected: boolean | undefined;
  private type: string | undefined;

  observe(state: { isConnected?: boolean; type?: string }) {
    if (typeof state.isConnected !== "boolean") return false;
    const changed = state.isConnected && (
      this.connected === false ||
      (this.connected === true && !!this.type && !!state.type && this.type !== state.type)
    );
    this.connected = state.isConnected;
    this.type = state.type;
    return changed;
  }

  transportFailed() {
    // The first HTTP attempt can fail before the native network observer has
    // delivered its initial state. Treat the next known connection as a wake.
    if (this.connected === undefined) this.connected = false;
  }
}
