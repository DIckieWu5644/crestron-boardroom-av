using System;
using System.Text;
using Crestron.SimplSharp;
using Crestron.SimplSharp.CrestronSockets;
using BoardroomAV.Core.Interfaces;

namespace BoardroomAV.Program.Adapters
{
    /// <summary>
    /// Ready-to-use PJLink Class 1 TCP Display Driver for Crestron 4-Series processors.
    /// Swap SimulatedDisplayDriver with this class in ControlSystem.cs when connecting to a live display/projector.
    /// Default PJLink port is 4352.
    /// </summary>
    public sealed class PjLinkTcpDisplayDriver : IDisplayDriver
    {
        private readonly string _ipAddress;
        private readonly int _port;
        private readonly ILogger _logger;
        private TCPClient _client;
        private bool _disposed;

        public bool IsOnline => _client != null && _client.ClientStatus == SocketStatus.SOCKET_STATUS_CONNECTED;
        public bool IsPowerOn { get; private set; }
        public bool IsVideoMuted { get; private set; }
        public bool IsFrozen { get; private set; }
        public string StatusSummary =>
            $"PJLink Display ({_ipAddress}:{_port}) • {(IsOnline ? "Online" : "Disconnected")} • {(IsPowerOn ? "Power ON" : "Standby")}";

        public PjLinkTcpDisplayDriver(string ipAddress, int port, ILogger logger)
        {
            _ipAddress = ipAddress;
            _port = port;
            _logger = logger;
        }

        public void Connect()
        {
            if (_disposed) return;
            _client = new TCPClient(_ipAddress, _port, 1024);
            _client.SocketStatusChange += OnSocketStatusChange;
            _client.ConnectToServerAsync(OnConnectCallback);
        }

        private void OnConnectCallback(TCPClient client)
        {
            if (client.ClientStatus == SocketStatus.SOCKET_STATUS_CONNECTED)
            {
                _logger.Info($"[PJLink] Connected to display at {_ipAddress}:{_port}");
                client.ReceiveDataAsync(OnReceiveCallback);
            }
            else
            {
                _logger.Warn($"[PJLink] Connect attempt status: {client.ClientStatus}");
            }
        }

        private void OnReceiveCallback(TCPClient client, int bytesReceived)
        {
            if (bytesReceived <= 0) return;
            string response = Encoding.ASCII.GetString(client.IncomingDataBuffer, 0, bytesReceived).Trim();
            _logger.Info($"[PJLink RX] {response}");
            if (!_disposed && client.ClientStatus == SocketStatus.SOCKET_STATUS_CONNECTED)
            {
                client.ReceiveDataAsync(OnReceiveCallback);
            }
        }

        private void OnSocketStatusChange(TCPClient client, SocketStatus status)
        {
            _logger.Info($"[PJLink] Socket status: {status}");
        }

        private void SendCommand(string command)
        {
            if (!IsOnline)
            {
                _logger.Warn($"[PJLink TX skipped - offline] {command}");
                return;
            }

            byte[] payload = Encoding.ASCII.GetBytes(command + "\r");
            _client.SendDataAsync(payload, payload.Length, null);
            _logger.Info($"[PJLink TX] {command}");
        }

        public void SetPower(bool on)
        {
            IsPowerOn = on;
            if (!on)
            {
                IsVideoMuted = false;
                IsFrozen = false;
            }
            SendCommand(on ? "%1POWR 1" : "%1POWR 0");
        }

        public void SelectInput(string inputCommand, string sourceName)
        {
            IsVideoMuted = false;
            IsFrozen = false;
            SendCommand($"%1INPT {inputCommand}");
        }

        public void SetVideoMute(bool muted)
        {
            IsVideoMuted = muted;
            SendCommand(muted ? "%1AVMT 11" : "%1AVMT 10");
        }

        public void SetFreeze(bool frozen)
        {
            IsFrozen = frozen;
            SendCommand(frozen ? "%2FREZ 1" : "%2FREZ 0");
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            if (_client != null)
            {
                try
                {
                    _client.SocketStatusChange -= OnSocketStatusChange;
                    _client.DisconnectFromServer();
                    _client.Dispose();
                }
                catch { /* ignore shutdown errors */ }
                _client = null;
            }
        }
    }
}
