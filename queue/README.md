# Queue Teller

Bank Teller Queueing System

## About

Queue Teller runs the line at a bank. A customer takes a number at the kiosk by typing a name and picking a transaction such as deposit, withdrawal, bills payment, new account, loans or inquiries. The number goes to the end of a line, the first customer in a line is tagged Next, and the customer who arrives first is served first.

The transaction decides which counters can take the customer, and how busy a counter is decides which one gets them. Each counter keeps its own line as a linked queue with enqueue, dequeue, peek and size, and the line is rebuilt from the database when the server starts. If a counter goes on break, its waiting customers move to the end of the other open counters that handle their transaction.

- Kiosk: type a name, pick a transaction and get a number such as D-014
- Ticket: queue number, counter, transaction, people ahead, estimated wait and a prompt when it is the customer's turn
- Queue display: every counter with the number it is serving, the line from front to rear, waiting and served counts and a banner with the latest call
- Counter desk: open, break or close the counter, serve next, recall, complete, no show, cancel and issue a number for a walk-in customer
- Admin: live lines, daily totals, tickets by hour and by day, and the counters, services, users and ticket history

## Usage

1. Open the kiosk, type a name and pick a transaction to get a number.
2. Follow the number on the ticket page or on the queue display.
3. Log in as a teller, open the counter and press Serve Next when the window is free.
4. Press Complete when the transaction is done, or No Show if the customer is away.
5. Log in as the admin to manage counters, services and users and to read the totals.

Setup, seed commands and ports are in [INSTALLATION.md](../docs/queue/INSTALLATION.md).

## Credits

Author: ryzkeos
Published: December 2, 2026
Built with Next.js, React, TypeScript, Fastify, SQLite and Zod. Names and numbers in the sample data are made up.
