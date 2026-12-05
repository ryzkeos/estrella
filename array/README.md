# Slot Stage

Online concert ticketing.

## About

Slot Stage is a ticketing website for live concerts. Each concert has sections, and each section has a seat map. Under the hood a section is an array of slots, and every slot is found by its index, which is the row times the number of columns plus the column.

A buyer picks seats on the map or uses best available, and the seats are reserved for ten minutes while the buyer pays. After the payment every seat becomes a ticket with a code and a QR image, and a refund puts the seat back on sale until 24 hours before the concert.

The admin runs the system. The admin creates concerts, uploads the poster, builds the sections with their rows, columns and price, blocks or releases single seats, publishes or cancels a show, and reads the sales reports. Cancelling a show refunds every paid order. Staff accounts check tickets at the door, and every important action is written to an activity log.

The site has three roles, which are admin, staff and buyer. Anyone can browse the concerts and look at the boards, and an account is needed to take slots. Every account has a profile page with an editable name, email and phone, a password change and a photo with a crop dialog. The login page shows a stage with seats being taken.

The database starts empty. `npm run seed` creates the admin account, `npm run seed:info` loads the mock concerts, sections, buyers, orders and tickets, and `npm run seed:reset` wipes everything. The setup steps are in `../docs/array/INSTALLATION.md`.

## Credits

Author: ryzkeos
Published: 2026-12-01

## Version History

### v0.1 (2026-12-01)

- First version with the concert board, the array slot taking, the ten minute hold, the checkout, the QR tickets, the refunds, the check-in, the admin tools, the reports and the profile page.

### v0.2 (2026-12-02)

- Replaced the array wording on the pages with plain ticketing words, and labeled seats like A1, A2 and B2.
- Removed the home banner and the text on the login page for a cleaner look.
- Replaced the index controls with a simple selection panel and a best available button.

