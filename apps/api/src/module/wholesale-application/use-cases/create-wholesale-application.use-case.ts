import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Customer, User, notification_scope, user_role } from '@prisma/client';
import EmailConfig from 'config/email.config';
import { EmailService } from 'app/module/email/email.service';
import { AdminEmailRecipientResolver } from 'app/module/email/services/admin-email-recipient.resolver';
import { CreateSystemNotificationUseCase } from 'app/module/notification/use-cases/create-system-notification.use-case';
import { ConflictError } from 'common/response';
import { CreateWholesaleApplicationDto } from '../dto/create-wholesale-application.dto';
import { WholesaleApplicationRepository } from '../repositories/wholesale-application.repository';

@Injectable()
export class CreateWholesaleApplicationUseCase {
  private readonly logger = new Logger(CreateWholesaleApplicationUseCase.name);

  constructor(
    private readonly wholesaleApplicationRepository: WholesaleApplicationRepository,
    private readonly createSystemNotificationUseCase: CreateSystemNotificationUseCase,
    private readonly emailService: EmailService,
    private readonly adminEmailRecipientResolver: AdminEmailRecipientResolver,
    @Inject(EmailConfig.KEY)
    private readonly emailConfig: ConfigType<typeof EmailConfig>,
  ) {}

  async execute(
    dto: CreateWholesaleApplicationDto,
    currentUser?: Pick<User, 'id'> | null,
    currentCustomer?: Pick<Customer, 'id'> | null,
  ) {
    const existingPending =
      await this.wholesaleApplicationRepository.findPendingByEmail(dto.email);

    if (existingPending) {
      throw new ConflictError(
        'A pending wholesale application already exists for this email',
      );
    }

    const application = await this.wholesaleApplicationRepository.create({
      customer_id: currentCustomer?.id,
      full_name: dto.full_name,
      email: dto.email,
      phone: dto.phone,
      postcode: dto.postcode,
      address: dto.address,
      business_name: dto.business_name,
      message: dto.message,
    });

    await Promise.allSettled([
      this.notifyAdmins(
        application.id,
        dto,
        currentUser?.id,
        currentCustomer?.id,
      ),
      this.emailAdmins(application.id, dto),
    ]).then((results) => {
      for (const result of results) {
        if (result.status === 'rejected') {
          this.logger.warn(
            `Wholesale application side effect failed: ${result.reason?.message ?? result.reason}`,
          );
        }
      }
    });

    return application;
  }

  private async notifyAdmins(
    applicationId: string,
    dto: CreateWholesaleApplicationDto,
    userId?: string,
    customerId?: string,
  ) {
    await this.createSystemNotificationUseCase.execute({
      title: 'New wholesale application',
      content: `${dto.business_name} submitted a wholesale pricing request.`,
      type: 'WHOLESALE_APPLICATION_CREATED',
      scope: notification_scope.ROLE,
      target_roles: [user_role.ADMIN, user_role.STAFF],
      metadata: {
        wholesale_application_id: applicationId,
        business_name: dto.business_name,
        full_name: dto.full_name,
        email: dto.email,
        phone: dto.phone,
        postcode: dto.postcode,
        address: dto.address,
        user_id: userId,
        customer_id: customerId,
      },
    });
  }

  private async emailAdmins(
    applicationId: string,
    dto: CreateWholesaleApplicationDto,
  ) {
    const admins = await this.adminEmailRecipientResolver.resolve();

    if (admins.length === 0) {
      this.logger.warn(
        `Cannot send wholesale application email ${applicationId}: no active admin email found.`,
      );
      return;
    }

    await Promise.all(
      admins.map((admin) =>
        this.emailService.sendJob({
          to: admin.email,
          template: 'admin-wholesale-application',
          context: {
            subject: `New wholesale application: ${dto.business_name}`,
            applicationId,
            businessName: dto.business_name,
            fullName: dto.full_name,
            email: dto.email,
            phone: dto.phone,
            postcode: dto.postcode,
            address: dto.address,
            message: dto.message,
            adminApplicationUrl: `${this.emailConfig.adminUrl}/wholesale-applications`,
            submittedAt: new Date().toLocaleString('en-GB', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
            year: new Date().getFullYear(),
          },
          idempotencyKey: `admin-wholesale-application:${applicationId}:${admin.id}`,
        }),
      ),
    );
  }
}
