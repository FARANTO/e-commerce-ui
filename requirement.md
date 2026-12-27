# Customer Profile and Shipping Address Requirements

## Profile
- [x] All profiles can change their password by providing their current password and a new password.

## Customer profile

- [x] Customers can edit their profile and provide the information needed for a shipping address.
- [x] The editable profile includes every field in the checkout Shipping Address form: name, email, phone number, street address, and city.
- [x] Both clients and admins can update their profile picture from the profile editing page.
- [x] After creating a new account, the customer is taken to the profile editing page.
- [x] After an admin logs in, they stay in the client-side UI and are taken to the profile editing page.
- [x] On the profile editing page, admins see an **Admin portal** link that takes them to the admin-side UI.
- [x] Admins can use the storefront as customers, including normal customer shopping flows.

## Sign-out

- [x] All signed-in profiles, including clients and admins, can sign out.
- [x] When an admin signs out, they return to the storefront.

## Admin UI sidebar

- [x] Remove the plus icons shown in the admin UI sidebar menu.
- [x] Keep only the icon that navigates to **All Customers**; remove the other navigation icons in that menu.

## Header profile link

- [x] In the header, show the signed-in customer's name in place of their email address, beside the cart icon.
- [x] Clicking the displayed name takes the customer to the profile editing page.
- [x] Remove the storefront notifications icon.

## Checkout shipping address

- [x] When a customer clicks **Continue** from the cart, prefill the checkout Shipping Address fields with the corresponding information saved in their profile.
- [x] Require a signed-in account to continue checkout and place an order; show an alert in the cart when a signed-out visitor clicks **Continue**.

## Admin UI navigation

- [x] Remove **Dashboard** and **Settings** from the admin UI navigation.
- [x] Keep **Profile** in the admin account menu and link it to the admin's storefront profile editing page.
- [x] Remove **Add User** and **Add Order** actions from the admin UI.

## Order tracking

- [x] Signed-in customers can view their own orders and see **Delivered** when an admin marks an order delivered; other active order states display as **In Process**.
- [x] Customers can cancel their own pending or processing orders before shipping; cancellation restores reserved inventory.

## Storefront footer

- [x] Remove all links from the storefront footer except **Homepage**.

## Product details

- [x] Product names and images on product cards link to that product's own details page, including products newly added by an admin.
- [x] The **Admin portal** link uses the storefront's `/admin` route so an admin can navigate to the admin-side UI through the configured proxy.
