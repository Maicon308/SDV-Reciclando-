import socket

for port in [8765, 5186, 15432]:
    with socket.socket() as sock:
        try:
            sock.bind(('127.0.0.1', port))
            print(port, 'available')
        except OSError as exc:
            print(port, str(exc))
