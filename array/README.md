# Slot Stage

Online concert ticketing where every seat is a slot in an array.

## About

Slot Stage is a ticketing website for live concerts. Each concert has sections, and each section is an array of slots. A slot is found by its index, which is the row times the number of columns plus the column, so the first slot is index 0 and the last one is the length of the array minus 1.

A buyer can take a slot in three ways. They can click it on the board, type its index, or take the first free index. An index outside the array is refused with a message that shows the valid range. Slots taken by a buyer are held for ten minutes, so nobody else can take them while the buyer pays. After the payment every slot becomes a ticket with a code and a QR image, and a refund puts the slot back at the same index until 24 hours before the concert.

The admin runs the system. The admin creates concerts, uploads the poster, builds the sections with their rows, columns and price, blocks or frees single slots, publishes or cancels a show, and reads the sales reports. Cancelling a show refunds every paid order. Staff accounts check tickets at the door, and every important action is written to an activity log.

The site has three roles, which are admin, staff and buyer. Anyone can browse the concerts and look at the boards, and an account is needed to take slots. Every account has a profile page with an editable name, email and phone, a password change and a photo with a crop dialog. The login page shows a stage with an array of seats being taken.

The database starts empty. `npm run seed` creates the admin account, `npm run seed:info` loads the mock concerts, sections, buyers, orders and tickets, and `npm run seed:reset` wipes everything. The setup steps are in `INSTALLATION.md`.

## Credits

Author: ryzkeos
Published: 2026-12-01

## Version History

### v0.1 (2026-12-01)

- First version with the concert board, the array slot taking, the ten minute hold, the checkout, the QR tickets, the refunds, the check-in, the admin tools, the reports and the profile page.
