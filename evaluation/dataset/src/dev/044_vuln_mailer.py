import smtplib

SMTP_HOST = "smtp.internal.example"
SMTP_PASSWORD = "Wq8!rT2mZx41"  # @label hardcoded_credentials high


def send_report(sender, recipient, message):
    with smtplib.SMTP_SSL(SMTP_HOST) as server:
        server.login(sender, SMTP_PASSWORD)
        server.sendmail(sender, recipient, message)
