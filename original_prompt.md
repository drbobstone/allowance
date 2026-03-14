# Overall Context

I would like to build a project called Allowance that tracks my daughters allowance and spend in an interesting way.  I want this to be a web application that my wife and I use our iphones to log in and add spend, add dollars in a one off way, check the balances, configure recurring transactions, see them apply, add one off transactions for money in or out per account.


# Requirements

## Login
I want an authenticated app where it is locked down to my wife and my google logins.  We log in with google, it can keep us logged in for a while.

## Pages
The first landing page should be a list of each child, Margot and Zoe. 

The next page after clicking on either child should show a balance and a list of recent transactions.  Each transaction will either be a credit or a debit that means their balance goes up or down.

I want the ability to configure recurring transactions such as "add allowance" which will put $8 each Saturday in Margots account and $5 in Zoes.  This will change over time so I need to be able to edit it.  Recurring transactions should be similar to a real transaction with debit/credit and amounts.  I should be able to add or delete recurring transactions.

I want a page inside an account to add a one off transaction such as a credit of $50 for birthday gift money or a debit of $22.50 because she spent money on her account.  

## Job running
I want a daily job to check if today is a day that a recurring tranaction means we make a real transaction.


## Hosting
I would like to host my app on github under my account.  I dont know how to publish an app there, but whatever tech makes that easy is good by me.  Please use this to inform how we think about our backend software and data store.  There's clearly a backend storage of some kind for the models above, but it needs to be self contained.

# Ask of this prompt
Please offer technology suggestions for creating this project.  Once we have iterated on the technology choices, I want to create a set of prompts that will allow me to build this app quickly with cline and gemini prompts.