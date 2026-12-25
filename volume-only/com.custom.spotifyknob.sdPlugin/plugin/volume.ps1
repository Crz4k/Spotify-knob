Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Collections.Generic;
using System.Runtime.InteropServices;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator {}

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { void EnumAudioEndpoints(int flow, int state, out IMMDeviceCollection devices); }

[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection { void GetCount(out int count); void Item(int i, out IMMDevice device); }

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { void Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }

[ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionManager2 {
  void GetAudioSessionControl(IntPtr a, int b, out IntPtr c);
  void GetSimpleAudioVolume(IntPtr a, int b, out IntPtr c);
  void GetSessionEnumerator(out IAudioSessionEnumerator e);
}

[ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionEnumerator { void GetCount(out int count); void GetSession(int i, [MarshalAs(UnmanagedType.IUnknown)] out object s); }

[ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionControl2 {
  void GetState(out int state); void GetDisplayName(); void SetDisplayName(); void GetIconPath(); void SetIconPath();
  void GetGroupingParam(); void SetGroupingParam(); void Register(); void Unregister();
  void GetSessionIdentifier(); void GetSessionInstanceIdentifier();
  [PreserveSig] int GetProcessId(out int pid);
}

[ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISimpleAudioVolume {
  void SetMasterVolume(float level, ref Guid ctx);
  void GetMasterVolume(out float level);
  void SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid ctx);
  void GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}

public static class Spotify {
  public static string Apply(float delta, bool toggleMute) {
    var found = new List<ISimpleAudioVolume>(); ISimpleAudioVolume main = null;
    var all = (IMMDeviceEnumerator)new MMDeviceEnumerator();
    IMMDeviceCollection devices; all.EnumAudioEndpoints(0, 1, out devices);
    int n; devices.GetCount(out n);
    for (int d = 0; d < n; d++) {
      IMMDevice device; devices.Item(d, out device);
      Guid iid = typeof(IAudioSessionManager2).GUID; object o;
      device.Activate(ref iid, 23, IntPtr.Zero, out o);
      IAudioSessionEnumerator sessions; ((IAudioSessionManager2)o).GetSessionEnumerator(out sessions);
      int count; sessions.GetCount(out count);
      for (int i = 0; i < count; i++) {
        object s; sessions.GetSession(i, out s);
        int pid; ((IAudioSessionControl2)s).GetProcessId(out pid);
        try { if (!Process.GetProcessById(pid).ProcessName.Equals("Spotify", StringComparison.OrdinalIgnoreCase)) continue; }
        catch (ArgumentException) { continue; }
        var v = (ISimpleAudioVolume)s; found.Add(v);
        int state; ((IAudioSessionControl2)s).GetState(out state);
        if (state == 1) main = v; // the one that is playing
      }
    }
    if (found.Count == 0) return "no Spotify audio session found";
    if (main == null) main = found[0];
    // read once, then give every Spotify session the same value so they cannot drift apart
    Guid ctx = Guid.Empty; float level; main.GetMasterVolume(out level); bool muted; main.GetMute(out muted);
    if (toggleMute) muted = !muted; else { level = Math.Max(0f, Math.Min(1f, level + delta)); if (delta != 0) muted = false; } // turning unmutes
    foreach (var v in found) { if (toggleMute) v.SetMute(muted, ref ctx); else { v.SetMasterVolume(level, ref ctx); v.SetMute(muted, ref ctx); } }
    return "sessions=" + found.Count + " level=" + Math.Round(level * 100) + " muted=" + muted;
  }
}
'@

while ($null -ne ($line = [Console]::In.ReadLine())) {
  $parts = $line.Split(' ')
  try {
    if ($parts[0] -eq 'mute') { [Console]::Out.WriteLine([Spotify]::Apply(0, $true)) }
    else { [Console]::Out.WriteLine([Spotify]::Apply([float]::Parse($parts[1], [Globalization.CultureInfo]::InvariantCulture), $false)) }
  } catch { [Console]::Out.WriteLine("failed: $_") }
}
